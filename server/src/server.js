import { createServer } from 'node:http';
import app from './app.js';
import { config } from './config/index.js';
import { prisma } from './db.js';
import { initSocket, attachRedisAdapter } from './socket/index.js';
import { initCache, closeCache } from './cache/index.js';

const httpServer = createServer(app);

// Socket.io підключається до HTTP-сервера, а не до app; io доступний у контролерах через app.get('io')
const io = initSocket(httpServer);
app.set('io', io);

// Redis потрібен для кешу та горизонтального масштабування WebSocket; без REDIS_URL працюємо в межах одного процесу
let closeAdapter;
if (process.env.REDIS_URL) {
  try {
    await initCache(process.env.REDIS_URL);
    closeAdapter = await attachRedisAdapter(io, process.env.REDIS_URL);
    console.log('Redis підключено: кеш і Socket.io адаптер');
  } catch (err) {
    console.error('Redis недоступний, працюємо без нього:', err.message);
  }
}

httpServer.listen(config.port, () => {
  console.log(`Сервер запущено на порту ${config.port}`);
  console.log(`Документація API: http://localhost:${config.port}/api-docs`);
});

const shutdown = async () => {
  io.close(); // закриває і HTTP-сервер
  await Promise.allSettled([closeAdapter?.(), closeCache(), prisma.$disconnect()]);
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
