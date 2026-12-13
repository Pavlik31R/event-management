import { prisma } from '../db.js';
import { AppError } from '../utils/AppError.js';

// Дозволяє доступ адміністратору або власнику запису (record[field] === userId)
export const ownerOnly = (model, field) => async (req, res, next) => {
  const record = await prisma[model].findUnique({ where: { id: req.params.id } });
  if (!record) throw new AppError(404, 'Запис не знайдено');
  if (req.user.role !== 'ADMIN' && record[field] !== req.user.userId) {
    throw new AppError(403, 'Ви не маєте прав на цей запис');
  }
  next();
};

// Не-адміністратор завжди діє від власного імені
export const forceOwnField = (field) => (req, res, next) => {
  if (req.user.role !== 'ADMIN' || req.body[field] === undefined) req.body[field] = req.user.userId;
  next();
};

export const stripField = (field) => (req, res, next) => {
  if (req.user.role !== 'ADMIN') delete req.body[field];
  next();
};

// Звичайний користувач бачить у списку лише власні записи
export const scopeListToUser = (field) => (req, res, next) => {
  if (req.user.role !== 'ADMIN') req.parsedQuery[field] = req.user.userId;
  next();
};

// Звичайний користувач може лише скасувати квиток
export const cancelOnly = (req, res, next) => {
  if (req.user.role !== 'ADMIN' && req.body.status !== 'CANCELLED') {
    throw new AppError(403, 'Можна лише скасувати квиток (status: CANCELLED)');
  }
  next();
};
