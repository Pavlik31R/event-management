import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/db.js';
import { createUser, cleanup, bearer } from './helpers.js';

const emails = ['ops-admin@example.com', 'ops-user@example.com'];
let admin, user;

describe('Кеш, статистика, метрики, health', () => {
  before(async () => {
    await cleanup(emails);
    [admin, user] = await Promise.all([createUser(emails[0], 'ADMIN'), createUser(emails[1])]);
  });
  after(async () => {
    await cleanup(emails);
    await prisma.location.deleteMany({ where: { city: 'OpsCity' } });
    await prisma.$disconnect();
  });

  test('кеш списку локацій: MISS → HIT → інвалідація після запису', async () => {
    const get = () => request(app).get('/api/locations?city=OpsCity');
    assert.equal((await get()).headers['x-cache'], 'MISS');
    assert.equal((await get()).headers['x-cache'], 'HIT');

    const created = await request(app).post('/api/locations').set(bearer(admin.accessToken))
      .send({ name: 'Ops Hall', address: 'Ops st 1', city: 'OpsCity', capacity: 10 });
    assert.equal(created.status, 201);
    const after = await get();
    assert.equal(after.headers['x-cache'], 'MISS');
    assert.equal(after.body.data.length, 1); // не застаріле значення
    assert.equal((await get()).headers['x-cache'], 'HIT');
  });

  test('статистика: лише MODERATOR/ADMIN, агрегація сирим SQL', async () => {
    assert.equal((await request(app).get('/api/stats/overview').set(bearer(user.accessToken))).status, 403);
    const res = await request(app).get('/api/stats/overview').set(bearer(admin.accessToken));
    assert.equal(res.status, 200);
    assert.equal(typeof res.body.totals.events, 'number');
    assert.ok(Array.isArray(res.body.topEvents));
    assert.ok(Array.isArray(res.body.ticketsByStatus));
    assert.ok(Array.isArray(res.body.eventsByMonth));
  });

  test('health та метрики', async () => {
    assert.equal((await request(app).get('/health')).body.status, 'ok');
    assert.equal((await request(app).get('/api/health')).status, 200);
    const m = await request(app).get('/metrics');
    assert.equal(m.status, 200);
    assert.match(m.text, /http_request_duration_seconds_count/);
    assert.match(m.text, /cache_operations_total/);
  });
});
