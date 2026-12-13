import { createClient } from 'redis';
import { cacheOps } from '../metrics.js';

// Кеш з Redis (якщо задано REDIS_URL) або в пам'яті процесу.
// Інвалідація — через «версію» префікса: INCR версії робить усі старі ключі недосяжними (O(1), без SCAN).
let redis = null;
const memory = new Map(); // key -> { value, expires }
const versions = new Map(); // prefix -> number
const MAX_MEMORY_ENTRIES = 1000;

export async function initCache(url) {
  if (!url) return;
  const client = createClient({ url });
  client.on('error', (err) => console.error('Redis (cache):', err.message));
  await client.connect();
  redis = client;
}

export const closeCache = () => redis?.quit();

const getVersion = async (prefix) =>
  redis ? (await redis.get(`cache:v:${prefix}`)) ?? '0' : String(versions.get(prefix) ?? 0);

/** Повертає { value, hit }. Помилки Redis не ламають запит: значення обчислюється напряму. */
export async function wrap(prefix, key, ttlSeconds, compute) {
  let fullKey;
  try {
    fullKey = `cache:${prefix}:${await getVersion(prefix)}:${key}`;
    const cached = redis ? await redis.get(fullKey) : memory.get(fullKey);
    if (redis && cached) { cacheOps.inc({ prefix, result: 'hit' }); return { value: JSON.parse(cached), hit: true }; }
    if (!redis && cached && cached.expires > Date.now()) { cacheOps.inc({ prefix, result: 'hit' }); return { value: cached.value, hit: true }; }
  } catch (err) {
    console.error('Кеш недоступний:', err.message);
    return { value: await compute(), hit: false };
  }

  cacheOps.inc({ prefix, result: 'miss' });
  const value = await compute();
  try {
    if (redis) {
      await redis.set(fullKey, JSON.stringify(value), { EX: ttlSeconds });
    } else {
      if (memory.size >= MAX_MEMORY_ENTRIES) memory.delete(memory.keys().next().value);
      memory.set(fullKey, { value, expires: Date.now() + ttlSeconds * 1000 });
    }
  } catch (err) {
    console.error('Не вдалося записати в кеш:', err.message);
  }
  return { value, hit: false };
}

export async function invalidate(...prefixes) {
  for (const prefix of new Set(prefixes)) {
    try {
      if (redis) await redis.incr(`cache:v:${prefix}`);
      else versions.set(prefix, (versions.get(prefix) ?? 0) + 1);
    } catch (err) {
      console.error('Не вдалося інвалідувати кеш:', err.message);
    }
  }
}
