import { reply, safe } from './util.js';

const PUBLIC_ROOMS = new Set(['events', 'locations', 'tags', 'presence']);

// Кімнати, до яких клієнт може приєднатися сам. user:<id> і admin видаються автоматично.
export function canJoin(user, room) {
  if (typeof room !== 'string' || room.length > 64) return false;
  if (PUBLIC_ROOMS.has(room) || /^event:\d+$/.test(room)) return true;
  return room === 'admin' && user.role === 'ADMIN';
}

export function registerRoomHandlers(socket) {
  socket.on('room:join', safe(socket, async (room, ack) => {
    if (!canJoin(socket.user, room)) return reply(socket, ack, { ok: false, error: 'forbidden_room' });
    await socket.join(room);
    reply(socket, ack, { ok: true, room });
  }));

  socket.on('room:leave', safe(socket, async (room, ack) => {
    if (typeof room !== 'string' || room.startsWith('user:')) return reply(socket, ack, { ok: false, error: 'forbidden_room' });
    await socket.leave(room);
    reply(socket, ack, { ok: true, room });
  }));
}
