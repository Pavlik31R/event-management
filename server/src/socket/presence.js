import { safe } from './util.js';

// fetchSockets працює й між кількома серверами (з Redis-адаптером), тому дані беремо з socket.data
export async function getOnlineUserIds(io) {
  const sockets = await io.fetchSockets();
  return [...new Set(sockets.map((s) => s.data.userId))];
}

const countSockets = async (io, userId) => (await io.in(`user:${userId}`).fetchSockets()).length;

export function registerPresence(io, socket) {
  const { userId } = socket.data;

  countSockets(io, userId).then((n) => {
    if (n === 1) io.to('presence').emit('presence:update', { userId, online: true });
  });

  socket.on('presence:list', safe(socket, async (ack) => {
    if (typeof ack === 'function') ack({ ok: true, online: await getOnlineUserIds(io) });
  }));

  socket.on('disconnect', async () => {
    // Користувач офлайн, лише коли закрито всі його з'єднання (кілька вкладок)
    if ((await countSockets(io, userId)) === 0) io.to('presence').emit('presence:update', { userId, online: false });
  });
}
