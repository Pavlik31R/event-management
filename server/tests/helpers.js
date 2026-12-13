import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/db.js';

export const png = Buffer.from('89504e470d0a1a0a', 'hex');
export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

// Реєструє користувача через API, за потреби підвищує роль і повертає токени
export async function createUser(email, role = 'USER', password = 'testpassword123') {
  await prisma.user.deleteMany({ where: { email } });
  await request(app).post('/api/auth/register').send({ email, password, name: 'Tester' });
  if (role !== 'USER') await prisma.user.update({ where: { email }, data: { role } });
  const login = await request(app).post('/api/auth/login').send({ email, password });
  return { email, password, id: login.body.user.id, ...login.body.tokens };
}

export async function cleanup(emails) {
  const users = await prisma.user.findMany({ where: { email: { in: emails } }, select: { id: true } });
  const ids = users.map((u) => u.id);
  await prisma.event.deleteMany({ where: { organizerId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}
