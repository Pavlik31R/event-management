import { prisma } from '../db.js';
import { publish } from '../realtime/index.js';

export async function getAvailability(eventId) {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { location: { select: { capacity: true } } } });
  if (!event) return null;
  const taken = await prisma.ticket.count({ where: { eventId, status: { not: 'CANCELLED' } } });
  const capacity = event.location.capacity;
  return { eventId, taken, capacity, available: Math.max(capacity - taken, 0) };
}

// Оновлення кількості вільних місць у реальному часі
export async function publishAvailability(eventId) {
  const data = await getAvailability(eventId);
  if (data) await publish([`event:${eventId}`, 'events'], 'event:availability', data);
}
