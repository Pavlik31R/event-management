import { prisma } from '../db.js';
import { safe } from './util.js';

const MAX_REPLAY = 500;

/**
 * Відновлення пропущених подій після reconnect.
 * Клієнт надсилає { lastEventId } — id останньої отриманої події — і отримує все новіше з кімнат, у яких він зараз є.
 * Якщо подій більше за ліміт, truncated=true: клієнту краще перезавантажити дані через REST.
 */
export function registerSyncHandlers(socket) {
  socket.on('sync', safe(socket, async (payload, ack) => {
    if (typeof ack !== 'function') return;
    const lastEventId = Number(payload?.lastEventId);
    const { _max } = await prisma.realtimeEvent.aggregate({ _max: { id: true } });
    const latestEventId = _max.id ?? 0;

    const rooms = [...socket.rooms].filter((r) => r !== socket.id && !r.startsWith('user:'));
    if (!Number.isInteger(lastEventId) || lastEventId < 0 || !rooms.length) {
      return ack({ ok: true, events: [], truncated: false, latestEventId });
    }

    const rows = await prisma.realtimeEvent.findMany({
      where: { id: { gt: lastEventId }, rooms: { hasSome: rooms } },
      orderBy: { id: 'asc' },
      take: MAX_REPLAY + 1,
    });
    const events = rows.slice(0, MAX_REPLAY).map((r) => ({ id: r.id, name: r.name, rooms: r.rooms, payload: r.payload, ts: r.createdAt.toISOString() }));
    ack({ ok: true, events, truncated: rows.length > MAX_REPLAY, latestEventId });
  }));
}
