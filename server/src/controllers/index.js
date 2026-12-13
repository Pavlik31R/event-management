import * as models from '../models/index.js';
import { createController } from './createController.js';
import { hashPassword } from '../utils/password.js';
import { prisma } from '../db.js';
import { publish } from '../realtime/index.js';
import { safeNotify } from '../services/notifications.js';
import { publishAvailability } from '../services/availability.js';

// Користувачі з активними квитками на подію (крім виконавця дії)
const ticketHolders = async (eventId, exceptUserId) => {
  const tickets = await prisma.ticket.findMany({ where: { eventId, status: { not: 'CANCELLED' } }, select: { userId: true } });
  return tickets.map((t) => t.userId).filter((id) => id !== exceptUserId);
};

// Простий realtime для довідників: подія {name}:created|updated|deleted у кімнату
const roomHook = (entity, room) => async (action, record) => {
  await publish(room, `${entity}:${action}`, action === 'deleted' ? { id: Number(record.id) } : record);
};

export const userController = createController({
  model: models.userModel,
  label: 'Користувача',
  searchFields: ['name', 'email'],
  filterFields: ['role'],
  sortFields: ['id', 'name', 'createdAt'],
  prepare: async ({ password, ...rest }) => ({
    ...rest,
    ...(password && { password: await hashPassword(password) }),
  }),
});

export const locationController = createController({
  model: models.locationModel,
  label: 'Локацію',
  searchFields: ['name', 'address'],
  filterFields: ['city'],
  sortFields: ['id', 'name', 'capacity'],
  cache: { prefix: 'locations', ttl: 60 },
  invalidates: ['events'], // події містять дані локації
  onChange: roomHook('location', 'locations'),
});

export const tagController = createController({
  model: models.tagModel,
  label: 'Тег',
  searchFields: ['name'],
  sortFields: ['id', 'name'],
  cache: { prefix: 'tags', ttl: 60 },
  invalidates: ['events'],
  onChange: roomHook('tag', 'tags'),
});

export const eventController = createController({
  model: models.eventModel,
  label: 'Подію',
  searchFields: ['title', 'description'],
  filterFields: ['organizerId', 'locationId'],
  sortFields: ['startsAt', 'id', 'title', 'price', 'createdAt'],
  extraWhere: ({ tag, minPrice, maxPrice, from, to }) => ({
    ...(tag && { tags: { some: { name: tag } } }),
    ...((minPrice !== undefined || maxPrice !== undefined) && {
      price: { ...(minPrice !== undefined && { gte: minPrice }), ...(maxPrice !== undefined && { lte: maxPrice }) },
    }),
    ...((from || to) && { startsAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }),
  }),
  // tagIds -> зв'язок багато-до-багатьох
  prepare: async ({ tagIds, ...rest }, isUpdate) => ({
    ...rest,
    ...(tagIds && {
      tags: isUpdate ? { set: tagIds.map((id) => ({ id })) } : { connect: tagIds.map((id) => ({ id })) },
    }),
  }),
  cache: { prefix: 'events', ttl: 30 },
  invalidates: ['stats'],
  beforeRemove: async (event) => ({ holders: await ticketHolders(event.id) }),
  onChange: async (action, event, req, ctx) => {
    if (action === 'created') return publish('events', 'event:created', event);

    if (action === 'deleted') {
      await publish(['events', `event:${event.id}`], 'event:deleted', { id: Number(event.id) });
      return safeNotify(ctx?.holders ?? [], {
        type: 'EVENT_CANCELLED', priority: 'HIGH', title: 'Подію скасовано',
        body: `Подію «${event.title}» скасовано`, data: { eventId: event.id },
      });
    }

    await publish(['events', `event:${event.id}`], 'event:updated', event);
    // Сповіщаємо власників квитків лише про суттєві зміни; зміна часу чи місця — найвищий пріоритет
    const keys = Object.keys(req.body);
    const critical = keys.some((k) => ['startsAt', 'endsAt', 'locationId'].includes(k));
    if (critical || keys.some((k) => ['title', 'price'].includes(k))) {
      await safeNotify(await ticketHolders(event.id, req.user?.userId), {
        type: 'EVENT_UPDATED', priority: critical ? 'HIGH' : 'NORMAL', title: 'Подію змінено',
        body: `Подію «${event.title}» оновлено`, data: { eventId: event.id },
      });
    }
  },
});

export const ticketController = createController({
  model: models.ticketModel,
  label: 'Квиток',
  filterFields: ['eventId', 'userId', 'status'],
  sortFields: ['id', 'createdAt'],
  invalidates: ['stats'],
  onChange: async (action, ticket, req) => {
    const eventId = ticket.eventId;
    await publish([`event:${eventId}`, 'events'], `ticket:${action}`, {
      id: ticket.id, eventId, userId: ticket.userId, status: ticket.status,
    });
    await publishAvailability(eventId);

    const event = await prisma.event.findUnique({ where: { id: eventId }, select: { title: true, organizerId: true } });
    if (!event) return;
    const actor = ticket.user?.name ?? `користувач #${ticket.userId}`;
    if (action === 'created') {
      await safeNotify([event.organizerId].filter((id) => id !== ticket.userId), {
        type: 'TICKET', priority: 'NORMAL', title: 'Нова реєстрація',
        body: `${actor} зареєструвався на «${event.title}»`, data: { eventId, ticketId: ticket.id },
      });
      await safeNotify([ticket.userId], {
        type: 'TICKET', priority: 'LOW', title: 'Квиток зарезервовано',
        body: `Ви зареєструвалися на «${event.title}»`, data: { eventId, ticketId: ticket.id },
      });
    } else if (action === 'updated' && ticket.status === 'CANCELLED') {
      await safeNotify([event.organizerId].filter((id) => id !== ticket.userId), {
        type: 'TICKET', priority: 'NORMAL', title: 'Реєстрацію скасовано',
        body: `${actor} скасував реєстрацію на «${event.title}»`, data: { eventId, ticketId: ticket.id },
      });
    }
  },
});

export const auditLogController = createController({
  model: models.auditLogModel,
  label: 'Запис журналу',
  searchFields: ['action'],
  filterFields: ['userId', 'entity'],
  sortFields: ['createdAt', 'id'],
});
