import { z } from 'zod';

const id = z.coerce.number().int().positive();
const roleEnum = z.enum(['USER', 'MODERATOR', 'ADMIN']);
const statusEnum = z.enum(['RESERVED', 'PAID', 'CANCELLED']);
const password = z.string().min(8, 'Пароль має містити мінімум 8 символів').max(128);

export const idParams = z.object({ id });

export const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  q: z.string().trim().optional(),
  sortBy: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('asc'),
  // фільтри
  organizerId: id.optional(),
  locationId: id.optional(),
  eventId: id.optional(),
  userId: id.optional(),
  role: roleEnum.optional(),
  status: statusEnum.optional(),
  city: z.string().optional(),
  tag: z.string().trim().toLowerCase().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

const notificationType = z.enum(['INFO', 'EVENT_UPDATED', 'EVENT_CANCELLED', 'TICKET', 'SYSTEM']);
const notificationPriority = z.enum(['LOW', 'NORMAL', 'HIGH']);

export const notificationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  unread: z.enum(['true', 'false']).optional(),
  type: notificationType.optional(),
  priority: notificationPriority.optional(),
});

export const broadcastBody = z.object({
  title: z.string().trim().min(2).max(150),
  body: z.string().trim().min(2).max(1000),
  priority: notificationPriority.default('NORMAL'),
  type: z.enum(['INFO', 'SYSTEM']).default('SYSTEM'),
});

export const auth = {
  register: z.object({
    email: z.string().trim().toLowerCase().email('Некоректний email'),
    name: z.string().trim().min(2, 'Мінімум 2 символи').max(100),
    password,
  }),
  login: z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) }),
  refresh: z.object({ refreshToken: z.string().min(1) }),
  logout: z.object({ refreshToken: z.string().optional() }),
  changePassword: z
    .object({ currentPassword: z.string().min(1), newPassword: password })
    .refine((d) => d.currentPassword !== d.newPassword, {
      message: 'Новий пароль має відрізнятися від поточного',
      path: ['newPassword'],
    }),
};

const userBase = z.object({
  email: z.string().trim().toLowerCase().email('Некоректний email'),
  name: z.string().trim().min(2).max(100),
  password,
  role: roleEnum.optional(),
});
export const user = { create: userBase, update: userBase.partial() };

const locationBase = z.object({
  name: z.string().trim().min(2).max(150),
  address: z.string().trim().min(3).max(255),
  city: z.string().trim().min(2).max(100),
  capacity: z.number().int().positive('Місткість має бути додатною'),
});
export const location = { create: locationBase, update: locationBase.partial() };

const tagBase = z.object({ name: z.string().trim().toLowerCase().min(2).max(50) });
export const tag = { create: tagBase, update: tagBase.partial() };

const eventBase = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(5000).nullish(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  price: z.number().min(0),
  imageUrl: z.string().url().nullish(),
  organizerId: id,
  locationId: id,
  tagIds: z.array(id).optional(),
});
const datesOk = (d) => !d.startsAt || !d.endsAt || d.endsAt > d.startsAt;
const datesMsg = { message: 'endsAt має бути пізніше за startsAt', path: ['endsAt'] };
export const event = {
  // organizerId необов'язковий: за замовчуванням — поточний користувач
  create: eventBase.partial({ organizerId: true, price: true }).refine(datesOk, datesMsg),
  update: eventBase.partial().refine(datesOk, datesMsg),
};

const ticketBase = z.object({ eventId: id, userId: id.optional(), status: statusEnum.optional() });
export const ticket = { create: ticketBase, update: z.object({ status: statusEnum }) };
