import { socketRateLimited } from '../metrics.js';

const WINDOW_MS = 10_000;
const LIMIT = Number(process.env.WS_RATE_LIMIT) || 30;

// Обмеження частоти подій від одного з'єднання (фіксоване вікно). Зайві пакети відкидаються.
export function applyRateLimit(socket) {
  let count = 0;
  let windowStart = Date.now();
  socket.use((packet, next) => {
    const now = Date.now();
    if (now - windowStart >= WINDOW_MS) { windowStart = now; count = 0; }
    if (++count <= LIMIT) return next();

    socketRateLimited.inc();
    const ack = packet.at(-1);
    if (typeof ack === 'function') ack({ ok: false, error: 'rate_limited' });
    else socket.emit('app:error', { code: 'rate_limited', event: packet[0] });
  });
}
