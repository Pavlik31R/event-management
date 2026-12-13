import { prisma } from '../db.js';
import { AppError } from '../utils/AppError.js';
import { notify } from '../services/notifications.js';

export async function list(req, res) {
  const { page, limit, unread, type, priority } = req.parsedQuery;
  const where = {
    userId: req.user.userId,
    ...(unread === 'true' && { readAt: null }),
    ...(unread === 'false' && { readAt: { not: null } }),
    ...(type && { type }),
    ...(priority && { priority }),
  };
  const [data, total] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    prisma.notification.count({ where }),
  ]);
  const totalPages = Math.ceil(total / limit);
  res.json({ data, pagination: { page, limit, total, totalPages, hasMore: page < totalPages } });
}

export async function unreadCount(req, res) {
  const count = await prisma.notification.count({ where: { userId: req.user.userId, readAt: null } });
  res.json({ count });
}

export async function markRead(req, res) {
  // updateMany з userId у where: чужі сповіщення змінити неможливо
  const { count } = await prisma.notification.updateMany({
    where: { id: req.params.id, userId: req.user.userId },
    data: { readAt: new Date() },
  });
  if (!count) throw new AppError(404, 'Сповіщення не знайдено');
  res.json({ message: 'Позначено прочитаним' });
}

export async function readAll(req, res) {
  const { count } = await prisma.notification.updateMany({
    where: { userId: req.user.userId, readAt: null },
    data: { readAt: new Date() },
  });
  res.json({ updated: count });
}

export async function remove(req, res) {
  const { count } = await prisma.notification.deleteMany({ where: { id: req.params.id, userId: req.user.userId } });
  if (!count) throw new AppError(404, 'Сповіщення не знайдено');
  res.status(204).end();
}

// Розсилка всім користувачам пакетами по 500 (batch)
export async function broadcast(req, res) {
  const users = await prisma.user.findMany({ select: { id: true } });
  const created = await notify(users.map((u) => u.id), req.body);
  res.status(201).json({ recipients: created.length });
}
