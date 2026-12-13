const lastArgIsAck = (args) => (typeof args.at(-1) === 'function' ? args.at(-1) : null);

// Відповідь клієнту: через acknowledgement, а якщо його немає — подією app:error
export const reply = (socket, ack, data) => {
  if (ack) return ack(data);
  if (!data.ok) socket.emit('app:error', { code: data.error });
};

// Обгортка обробника: помилки не валять процес, клієнт отримує app:error / ack({ ok:false })
export const safe = (socket, handler) => async (...args) => {
  try {
    await handler(...args);
  } catch (err) {
    console.error('Помилка WebSocket-обробника:', err);
    reply(socket, lastArgIsAck(args), { ok: false, error: 'internal' });
  }
};
