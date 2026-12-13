import { createHash } from 'node:crypto';
import { prisma } from '../db.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const publicUser = { id: true, email: true, name: true, role: true, avatar: true, createdAt: true };

// Створює пару токенів; у БД зберігається лише SHA-256 хеш refresh токена, щоб його можна було відкликати
async function issueTokens(user) {
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);
  const { exp } = verifyRefreshToken(refreshToken);
  await prisma.refreshToken.create({
    data: { tokenHash: sha256(refreshToken), userId: user.id, expiresAt: new Date(exp * 1000) },
  });
  return { accessToken, refreshToken };
}

const revokeAll = (userId) =>
  prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });

export async function register(req, res) {
  const { email, password, name } = req.body;
  if (await prisma.user.findUnique({ where: { email } })) {
    throw new AppError(409, 'Користувач з таким email вже існує');
  }
  const user = await prisma.user.create({
    data: { email, name, password: await hashPassword(password) }, // роль завжди USER
    select: publicUser,
  });
  res.locals.auditUserId = user.id;
  res.status(201).json({ message: 'Користувача успішно зареєстровано', user, tokens: await issueTokens(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  // Однакова відповідь для неіснуючого email і хибного пароля
  if (!user || !(await comparePassword(password, user.password))) {
    throw new AppError(401, 'Невірний email або пароль');
  }
  res.locals.auditUserId = user.id;
  const { password: _password, ...userWithoutPassword } = user;
  res.json({ message: 'Успішний вхід', user: userWithoutPassword, tokens: await issueTokens(user) });
}

export async function refresh(req, res) {
  const { refreshToken } = req.body;
  try {
    verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError(401, 'Недійсний refresh токен');
  }

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: sha256(refreshToken) },
    include: { user: true },
  });
  if (!stored) throw new AppError(401, 'Недійсний refresh токен');

  if (stored.revokedAt) {
    // Повторне використання відкликаного токена — ознака викрадення: скасовуємо всі токени користувача
    await revokeAll(stored.userId);
    throw new AppError(401, 'Недійсний refresh токен');
  }

  // Ротація: старий токен відкликаємо, видаємо нову пару
  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  res.locals.auditUserId = stored.userId;
  res.json({ tokens: await issueTokens(stored.user) });
}

export async function logout(req, res) {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  res.status(204).end();
}

export async function me(req, res) {
  const user = await prisma.user.findUnique({ where: { id: req.user.userId }, select: publicUser });
  if (!user) throw new AppError(404, 'Користувача не знайдено');
  res.json({ user });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  if (!user || !(await comparePassword(currentPassword, user.password))) {
    throw new AppError(401, 'Поточний пароль невірний');
  }
  await prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(newPassword) } });
  await revokeAll(user.id); // усі сесії завершуються, потрібен новий вхід
  res.json({ message: 'Пароль змінено. Увійдіть повторно.' });
}
