import { prisma } from '../db.js';
import { realtimeEmitted } from '../metrics.js';

// Єдина точка публікації realtime-подій з контролерів і сервісів.
// Якщо Socket.io не ініціалізовано (наприклад, у HTTP-тестах), виклики нічого не роблять.
let io = null;
export const setIo = (instance) => { io = instance; };
export const getIo = () => io;

/**
 * Зберігає подію в журналі (порядковий id для відновлення після reconnect) і розсилає її в кімнати.
 * Одна подія може йти в кілька кімнат: клієнт, який є в обох, отримає її лише один раз.
 */
export async function publish(rooms, name, payload) {
  if (!io) return null;
  const targets = [].concat(rooms);
  const plain = JSON.parse(JSON.stringify(payload)); // Decimal/Date -> JSON
  let id = null;
  let createdAt = new Date();
  try {
    const row = await prisma.realtimeEvent.create({ data: { name, rooms: targets, payload: plain } });
    id = row.id;
    createdAt = row.createdAt;
  } catch (err) {
    console.error('Не вдалося зберегти realtime-подію:', err.message);
  }
  const envelope = { id, name, rooms: targets, payload: plain, ts: createdAt.toISOString() };
  io.to(targets).emit(name, envelope);
  realtimeEmitted.inc({ name });
  return envelope;
}

export const emitToUser = (userId, name, payload) => io?.to(`user:${userId}`).emit(name, payload);
