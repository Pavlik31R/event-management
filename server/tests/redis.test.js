import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { attachRedisAdapter } from '../src/socket/index.js';
import { initCache, closeCache, wrap, invalidate } from '../src/cache/index.js';

const skip = !process.env.REDIS_URL && 'потрібен REDIS_URL';
const servers = [];
const clients = [];
const closers = [];

async function startInstance() {
  const httpServer = createServer();
  const io = new Server(httpServer);
  closers.push(await attachRedisAdapter(io, process.env.REDIS_URL));
  io.on('connection', (s) => s.join('room'));
  httpServer.listen(0);
  await once(httpServer, 'listening');
  servers.push(io);
  return { io, url: `http://localhost:${httpServer.address().port}` };
}

before(() => (skip ? undefined : initCache(process.env.REDIS_URL)));
after(async () => {
  clients.forEach((c) => c.close());
  await Promise.all(servers.map((io) => new Promise((r) => io.close(r))));
  await Promise.allSettled(closers.map((c) => c()));
  await closeCache();
});

test('Redis-адаптер: подія з одного екземпляра доходить до клієнта на іншому', { skip }, async () => {
  const a = await startInstance();
  const b = await startInstance();
  const client = connect(b.url, { forceNew: true });
  clients.push(client);
  await once(client, 'connect');
  await new Promise((r) => setTimeout(r, 200)); // join у кімнату на сервері B

  const got = once(client, 'ping:test', { signal: AbortSignal.timeout(3000) });
  a.io.to('room').emit('ping:test', { from: 'A' });
  assert.deepEqual((await got)[0], { from: 'A' });
});

test('Redis-кеш: HIT, інвалідація версією префікса', { skip }, async () => {
  let calls = 0;
  const compute = async () => ({ n: ++calls });
  assert.equal((await wrap('redis-test', 'k', 30, compute)).hit, false);
  assert.equal((await wrap('redis-test', 'k', 30, compute)).hit, true);
  await invalidate('redis-test');
  const after = await wrap('redis-test', 'k', 30, compute);
  assert.equal(after.hit, false);
  assert.equal(after.value.n, 2);
});
