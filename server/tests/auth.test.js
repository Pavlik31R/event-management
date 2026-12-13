import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/db.js';
import { createUser, cleanup, bearer } from './helpers.js';

const user = { email: 'auth-test@example.com', password: 'testpassword123', name: 'Test User' };
const emails = [user.email, 'auth-test2@example.com'];

describe('Authentication API', () => {
  before(() => cleanup(emails));
  after(async () => {
    await cleanup(emails);
    await prisma.$disconnect();
  });

  test('реєструє користувача, пароль зберігається як Argon2id', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, user.email);
    assert.equal(res.body.user.role, 'USER');
    assert.equal(res.body.user.password, undefined);
    assert.ok(res.body.tokens.accessToken);

    const row = await prisma.user.findUnique({ where: { email: user.email } });
    assert.ok(row.password.startsWith('$argon2id$'));
  });

  test('не дозволяє призначити собі роль при реєстрації', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...user, email: 'auth-test2@example.com', role: 'ADMIN' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'USER');
  });

  test('409 для існуючого email', async () => {
    assert.equal((await request(app).post('/api/auth/register').send(user)).status, 409);
  });

  test('400 для короткого пароля та некоректного email', async () => {
    const short = await request(app).post('/api/auth/register').send({ ...user, email: 'x@example.com', password: 'short' });
    assert.equal(short.status, 400);
    assert.equal(short.body.details[0].field, 'password');
    const bad = await request(app).post('/api/auth/register').send({ ...user, email: 'not-an-email' });
    assert.equal(bad.status, 400);
  });

  test('вхід: правильні дані 200, хибний пароль та невідомий email 401', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.tokens.refreshToken);
    const wrong = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrongpassword' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'wrongpassword' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error, unknown.body.error);
  });

  test('/auth/me вимагає токен', async () => {
    assert.equal((await request(app).get('/api/auth/me')).status, 401);
    assert.equal((await request(app).get('/api/auth/me').set(bearer('garbage'))).status, 401);
    const u = await createUser(user.email);
    const res = await request(app).get('/api/auth/me').set(bearer(u.accessToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, user.email);
  });

  test('refresh: ротація, відкликання старого і всіх токенів при повторному використанні', async () => {
    const { refreshToken } = await createUser(user.email);
    const first = await request(app).post('/api/auth/refresh').send({ refreshToken });
    assert.equal(first.status, 200);
    assert.notEqual(first.body.tokens.refreshToken, refreshToken);

    assert.equal((await request(app).post('/api/auth/refresh').send({ refreshToken })).status, 401);
    const afterReuse = await request(app).post('/api/auth/refresh').send({ refreshToken: first.body.tokens.refreshToken });
    assert.equal(afterReuse.status, 401);
  });

  test('refresh: підроблений токен 401', async () => {
    assert.equal((await request(app).post('/api/auth/refresh').send({ refreshToken: 'fake' })).status, 401);
  });

  test('logout відкликає refresh токен', async () => {
    const { refreshToken } = await createUser(user.email);
    assert.equal((await request(app).post('/api/auth/logout').send({ refreshToken })).status, 204);
    assert.equal((await request(app).post('/api/auth/refresh').send({ refreshToken })).status, 401);
  });

  test('зміна пароля: перевіряє поточний, відкликає сесії, новий пароль працює', async () => {
    const u = await createUser(user.email);
    const auth = bearer(u.accessToken);

    const wrong = await request(app).post('/api/auth/change-password').set(auth).send({ currentPassword: 'nope-nope', newPassword: 'brandnewpass1' });
    assert.equal(wrong.status, 401);
    const same = await request(app).post('/api/auth/change-password').set(auth).send({ currentPassword: u.password, newPassword: u.password });
    assert.equal(same.status, 400);

    const ok = await request(app).post('/api/auth/change-password').set(auth).send({ currentPassword: u.password, newPassword: 'brandnewpass1' });
    assert.equal(ok.status, 200);
    assert.equal((await request(app).post('/api/auth/refresh').send({ refreshToken: u.refreshToken })).status, 401);
    assert.equal((await request(app).post('/api/auth/login').send({ email: u.email, password: u.password })).status, 401);
    assert.equal((await request(app).post('/api/auth/login').send({ email: u.email, password: 'brandnewpass1' })).status, 200);
  });
});
