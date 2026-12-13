import { createModel } from './createModel.js';

export const userModel = createModel('user', {
  select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true, updatedAt: true },
});
export const locationModel = createModel('location');
export const tagModel = createModel('tag');
export const eventModel = createModel('event', {
  include: { organizer: { select: { id: true, name: true } }, location: true, tags: true },
});
export const ticketModel = createModel('ticket', {
  include: {
    event: { select: { id: true, title: true, startsAt: true } },
    user: { select: { id: true, name: true, email: true } },
  },
});
export const auditLogModel = createModel('auditLog');
