import { prisma } from '../db.js';
import { emitToUser } from '../realtime/index.js';
import { notificationsCreated } from '../metrics.js';

const BATCH_SIZE = 500;

/**
 * Створює сповіщення для кількох користувачів пакетами (batch) і доставляє їх через WebSocket.
 * type: INFO | EVENT_UPDATED | EVENT_CANCELLED | TICKET | SYSTEM; priority: LOW | NORMAL | HIGH
 */
export async function notify(userIds, { type = 'INFO', priority = 'NORMAL', title, body, data }) {
  const ids = [...new Set(userIds)];
  const created = [];
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const chunk = ids.slice(i, i + BATCH_SIZE);
    const rows = await prisma.notification.createManyAndReturn({
      data: chunk.map((userId) => ({ userId, type, priority, title, body, ...(data && { data }) })),
    });
    for (const row of rows) emitToUser(row.userId, 'notification', row);
    created.push(...rows);
  }
  if (created.length) notificationsCreated.inc({ type, priority }, created.length);
  return created;
}

// Помилка доставки сповіщення не має ламати основну операцію
export const safeNotify = (...args) => notify(...args).catch((err) => console.error('Сповіщення не створено:', err.message));
