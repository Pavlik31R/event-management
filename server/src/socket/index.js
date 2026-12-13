import { Server } from 'socket.io';
import { createClient } from 'redis';
import { createAdapter } from '@socket.io/redis-adapter';
import { prisma } from '../db.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { setIo } from '../realtime/index.js';
import { socketConnections } from '../metrics.js';
import { applyRateLimit } from './rateLimit.js';
import { registerRoomHandlers } from './rooms.js';
import { registerSyncHandlers } from './sync.js';
import { registerPresence } from './presence.js';

const EVENT_LOG_TTL_MS = 24 * 60 * 60 * 1000;

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true },
  });
  setIo(io);

  // Автентифікація підключення: клієнт передає JWT у auth.token
  io.use((socket, next) => {
    try {
      socket.user = verifyAccessToken(socket.handshake.auth?.token);
      socket.data.userId = socket.user.userId;
      socket.data.role = socket.user.role;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, role } = socket.user;
    socketConnections.inc();

    socket.join(`user:${userId}`); // персональна кімната для сповіщень
    if (role === 'ADMIN') socket.join('admin');

    applyRateLimit(socket);
    registerRoomHandlers(socket);
    registerSyncHandlers(socket);
    registerPresence(io, socket);

    // Access токен короткоживучий: після його спливання з'єднання закривається,
    // клієнт оновлює токен (POST /api/auth/refresh) і підключається знову з новим auth.token
    const timer = setTimeout(() => {
      socket.emit('auth:expired');
      socket.disconnect(true);
    }, Math.max(socket.user.exp * 1000 - Date.now(), 0));
    timer.unref();

    socket.on('disconnect', () => {
      clearTimeout(timer);
      socketConnections.dec();
    });

    socket.emit('ready', { userId, role });
  });

  // Журнал подій зберігається добу — цього достатньо для відновлення після розриву
  const cleanup = setInterval(() => {
    prisma.realtimeEvent
      .deleteMany({ where: { createdAt: { lt: new Date(Date.now() - EVENT_LOG_TTL_MS) } } })
      .catch((err) => console.error('Очищення журналу подій:', err.message));
  }, 10 * 60 * 1000);
  cleanup.unref();

  return io;
}

// Redis-адаптер: події з одного екземпляра сервера доходять до клієнтів, підключених до інших
export async function attachRedisAdapter(io, url) {
  const pub = createClient({ url });
  const sub = pub.duplicate();
  pub.on('error', (err) => console.error('Redis (pub):', err.message));
  sub.on('error', (err) => console.error('Redis (sub):', err.message));
  await Promise.all([pub.connect(), sub.connect()]);
  io.adapter(createAdapter(pub, sub));
  return () => Promise.all([pub.quit(), sub.quit()]);
}
