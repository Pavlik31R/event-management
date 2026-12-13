import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/db.js';
import { createUser, cleanup, bearer } from './helpers.js';

const emails = ['rbac-user@example.com', 'rbac-user2@example.com', 'rbac-mod@example.com', 'rbac-mod2@example.com', 'rbac-admin@example.com'];
let u1, u2, mod, mod2, admin, locationId;

const eventBody = (extra = {}) => ({
  title: 'Test Event', startsAt: '2027-01-10T10:00:00Z', endsAt: '2027-01-10T12:00:00Z', price: 50, locationId, ...extra,
});

describe('Авторизація (ролі) та події', () => {
  before(async () => {
    await cleanup(emails);
    [u1, u2, mod, mod2, admin] = await Promise.all([
      createUser(emails[0]), createUser(emails[1]), createUser(emails[2], 'MODERATOR'),
      createUser(emails[3], 'MODERATOR'), createUser(emails[4], 'ADMIN'),
    ]);
    const loc = await request(app).post('/api/locations').set(bearer(admin.accessToken))
      .send({ name: 'RBAC Hall', address: 'Main st 1', city: 'RbacCity', capacity: 100 });
    locationId = loc.body.data.id;
  });
  after(async () => {
    await cleanup(emails);
    await prisma.location.deleteMany({ where: { city: 'RbacCity' } });
    await prisma.tag.deleteMany({ where: { name: { startsWith: 'rbac' } } });
    await prisma.$disconnect();
  });

  test('публічне читання подій без токена', async () => {
    const res = await request(app).get('/api/events');
    assert.equal(res.status, 200);
    assert.ok(res.body.pagination);
  });

  test('створення події: 401 без токена, 403 для USER, 201 для MODERATOR', async () => {
    assert.equal((await request(app).post('/api/events').send(eventBody())).status, 401);
    assert.equal((await request(app).post('/api/events').set(bearer(u1.accessToken)).send(eventBody())).status, 403);
    const ok = await request(app).post('/api/events').set(bearer(mod.accessToken)).send(eventBody({ organizerId: u1.id }));
    assert.equal(ok.status, 201);
    assert.equal(ok.body.data.organizerId, mod.id); // MODERATOR не може вказати чужого організатора
  });

  test('валідація: endsAt раніше за startsAt → 400', async () => {
    const res = await request(app).post('/api/events').set(bearer(mod.accessToken))
      .send(eventBody({ startsAt: '2027-01-10T12:00:00Z', endsAt: '2027-01-10T10:00:00Z' }));
    assert.equal(res.status, 400);
  });

  test('змінювати подію може лише організатор або ADMIN', async () => {
    const ev = (await request(app).post('/api/events').set(bearer(mod.accessToken)).send(eventBody())).body.data;
    const patch = (token) => request(app).patch(`/api/events/${ev.id}`).set(bearer(token)).send({ price: 99 });
    assert.equal((await patch(mod2.accessToken)).status, 403);
    assert.equal((await patch(mod.accessToken)).status, 200);
    assert.equal((await patch(admin.accessToken)).status, 200);
    assert.equal((await request(app).delete(`/api/events/${ev.id}`).set(bearer(mod2.accessToken))).status, 403);
    assert.equal((await request(app).delete(`/api/events/${ev.id}`).set(bearer(mod.accessToken))).status, 204);
    assert.equal((await request(app).get(`/api/events/${ev.id}`)).status, 404);
  });

  test('пагінація, пошук, фільтри та теги', async () => {
    const mk = (title, price, tagIds) => request(app).post('/api/events').set(bearer(mod.accessToken)).send(eventBody({ title, price, tagIds }));
    const tag = await request(app).post('/api/tags').set(bearer(mod.accessToken)).send({ name: 'rbac-tag' });
    for (let i = 1; i <= 5; i++) await mk(`Searchable-${i}`, i * 10, i % 2 ? [tag.body.data.id] : undefined);

    const page = await request(app).get('/api/events?q=searchable&limit=2&page=2&sortBy=price');
    assert.equal(page.body.data.length, 2);
    assert.equal(page.body.pagination.total, 5);
    assert.equal(page.body.pagination.totalPages, 3);
    assert.equal(page.body.pagination.hasMore, true);

    const price = await request(app).get('/api/events?q=searchable&minPrice=20&maxPrice=40');
    assert.equal(price.body.pagination.total, 3);
    const byTag = await request(app).get('/api/events?q=searchable&tag=rbac-tag');
    assert.equal(byTag.body.pagination.total, 3);
    const byLoc = await request(app).get(`/api/events?locationId=${locationId}&limit=100`);
    assert.ok(byLoc.body.data.every((e) => e.locationId === locationId));
    assert.equal((await request(app).get('/api/events?limit=1000')).status, 400);
  });

  test('/users доступний лише ADMIN', async () => {
    assert.equal((await request(app).get('/api/users')).status, 401);
    assert.equal((await request(app).get('/api/users').set(bearer(mod.accessToken))).status, 403);
    const res = await request(app).get('/api/users').set(bearer(admin.accessToken));
    assert.equal(res.status, 200);
    assert.ok(res.body.data.every((u) => u.password === undefined));
  });

  test('квитки: користувач бачить і змінює лише свої', async () => {
    const ev = (await request(app).post('/api/events').set(bearer(mod.accessToken)).send(eventBody())).body.data;
    const t = await request(app).post('/api/tickets').set(bearer(u1.accessToken)).send({ eventId: ev.id, userId: u2.id });
    assert.equal(t.status, 201);
    assert.equal(t.body.data.userId, u1.id); // userId береться з токена
    assert.equal((await request(app).post('/api/tickets').set(bearer(u1.accessToken)).send({ eventId: ev.id })).status, 409);

    assert.equal((await request(app).get(`/api/tickets/${t.body.data.id}`).set(bearer(u2.accessToken))).status, 403);
    const own = await request(app).get('/api/tickets').set(bearer(u2.accessToken));
    assert.equal(own.body.data.length, 0);
    assert.equal((await request(app).patch(`/api/tickets/${t.body.data.id}`).set(bearer(u1.accessToken)).send({ status: 'PAID' })).status, 403);
    assert.equal((await request(app).patch(`/api/tickets/${t.body.data.id}`).set(bearer(u1.accessToken)).send({ status: 'CANCELLED' })).status, 200);
  });

  test('журнал дій фіксує змінюючі запити (ADMIN)', async () => {
    await new Promise((r) => setTimeout(r, 200));
    const res = await request(app).get('/api/audit-logs?q=events&limit=5&sortBy=createdAt&order=desc').set(bearer(admin.accessToken));
    assert.equal(res.status, 200);
    assert.ok(res.body.data.length > 0);
    assert.equal((await request(app).get('/api/audit-logs').set(bearer(u1.accessToken))).status, 403);
  });

  test('невідомий маршрут і некоректний JSON', async () => {
    assert.equal((await request(app).get('/api/nope')).status, 404);
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
    assert.equal(bad.status, 400);
  });
});
