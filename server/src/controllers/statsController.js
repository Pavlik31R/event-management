import { prisma } from '../db.js';
import { wrap } from '../cache/index.js';
import { getIo } from '../realtime/index.js';
import { getOnlineUserIds } from '../socket/presence.js';
import { getAvailability } from '../services/availability.js';
import { AppError } from '../utils/AppError.js';

// Агрегація одним «сирим» SQL-запитом із JOIN замість обходу подій у JavaScript
export async function overview(req, res) {
  const { value, hit } = await wrap('stats', 'overview', 30, async () => {
    const [totals] = await prisma.$queryRaw`
      SELECT (SELECT count(*) FROM "Event")::int AS events,
             (SELECT count(*) FROM "Event" WHERE "startsAt" > now())::int AS upcoming,
             (SELECT count(*) FROM "User")::int AS users,
             (SELECT count(*) FROM "Ticket" WHERE status <> 'CANCELLED')::int AS tickets`;
    const topEvents = await prisma.$queryRaw`
      SELECT e.id, e.title,
             count(t.id) FILTER (WHERE t.status <> 'CANCELLED')::int AS sold,
             (count(t.id) FILTER (WHERE t.status = 'PAID') * e.price)::float8 AS revenue
      FROM "Event" e LEFT JOIN "Ticket" t ON t."eventId" = e.id
      GROUP BY e.id ORDER BY sold DESC, e.id LIMIT 5`;
    const ticketsByStatus = await prisma.$queryRaw`
      SELECT status::text AS status, count(*)::int AS count
      FROM "Ticket" GROUP BY status ORDER BY status`;
    const eventsByMonth = await prisma.$queryRaw`
      SELECT to_char("startsAt" AT TIME ZONE 'UTC', 'YYYY-MM') AS month, count(*)::int AS count
      FROM "Event" GROUP BY 1 ORDER BY 1`;
    return { totals, topEvents, ticketsByStatus, eventsByMonth };
  });
  res.set('X-Cache', hit ? 'HIT' : 'MISS').json(value);
}

export async function presence(req, res) {
  const io = getIo();
  res.json({ online: io ? await getOnlineUserIds(io) : [] });
}

export async function availability(req, res) {
  const data = await getAvailability(req.params.id);
  if (!data) throw new AppError(404, 'Подію не знайдено');
  res.json({ data });
}
