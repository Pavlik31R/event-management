import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { io as connect } from 'socket.io-client';
import app from '../src/app.js';
import { prisma } from '../src/db.js';
import { initSocket } from '../src/socket/index.js';
import { createUser, cleanup, bearer } from './helpers.js';

const httpServer = createServer(app);
const io = initSocket(httpServer);
app.set('io', io);
httpServer.listen(0);
await once(httpServer, 'listening');
const url = `http://localhost:${httpServer.address().port}`;

const clients = [];
const emails = ['ws-user@example.com', 'ws-user2@example.com', 'ws-mod@example.com', 'ws-admin@example.com'];
let user, user2, mod, admin, locationId;

const waitFor = (socket, name, ms = 3000) => once(socket, name, { signal: AbortSignal.timeout(ms) }).then(([data]) => data);
async function client(token, opts = {}) {
  const c = connect(url, { auth: { token }, forceNew: true, ...opts });
  clients.push(c);
  await waitFor(c, 'ready');
  return c;
}
const eventBody = (extra = {}) => ({
  title: 'WS Event', startsAt: '2027-02-10T10:00:00Z', endsAt: '2027-02-10T12:00:00Z', price: 10, locationId, ...extra,
});
const createEvent = async (extra) =>
  (await request(app).post('/api/events').set(bearer(mod.accessToken)).send(eventBody(extra))).body.data;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

describe('Socket.io: realtime, кімнати, сповіщення', () => {
  before(async () => {
    await cleanup(emails);
    [user, user2, mod, admin] = await Promise.all([
      createUser(emails[0]), createUser(emails[1]), createUser(emails[2], 'MODERATOR'), createUser(emails[3], 'ADMIN'),
    ]);
    const loc = await request(app).post('/api/locations').set(bearer(admin.accessToken))
      .send({ name: 'WS Hall', address: 'Main st 1', city: 'WsCity', capacity: 100 });
    locationId = loc.body.data.id;
  });
  after(async () => {
    clients.forEach((c) => c.close());
    await new Promise((r) => io.close(r));
    await cleanup(emails);
    await prisma.location.deleteMany({ where: { city: 'WsCity' } });
    await prisma.$disconnect();
  });

  test('підключення без токена або з підробленим токеном відхиляється', async () => {
    for (const auth of [{}, { token: 'garbage' }]) {
      const c = connect(url, { auth, reconnection: false, forceNew: true });
      clients.push(c);
      const error = await waitFor(c, 'connect_error');
      assert.equal(error.message, 'unauthorized');
    }
  });

  test('кімнати: дозволені, заборонені, автоматичні', async () => {
    const u = await client(user.accessToken);
    assert.deepEqual(await u.emitWithAck('room:join', 'events'), { ok: true, room: 'events' });
    assert.deepEqual(await u.emitWithAck('room:join', 'event:5'), { ok: true, room: 'event:5' });
    assert.equal((await u.emitWithAck('room:join', 'admin')).error, 'forbidden_room');
    assert.equal((await u.emitWithAck('room:join', `user:${user2.id}`)).error, 'forbidden_room'); // чужа персональна кімната
    assert.equal((await u.emitWithAck('room:join', 'whatever')).error, 'forbidden_room');

    const a = await client(admin.accessToken);
    assert.equal((await a.emitWithAck('room:join', 'admin')).ok, true);
    const adminSockets = await io.in('admin').fetchSockets();
    assert.ok(adminSockets.length >= 1);
  });

  test('події подій транслюються лише підписникам кімнати', async () => {
    const sub = await client(user.accessToken);
    const other = await client(user2.accessToken);
    await sub.emitWithAck('room:join', 'events');
    let otherGot = false;
    other.on('event:created', () => (otherGot = true));

    const got = waitFor(sub, 'event:created');
    const ev = await createEvent({ title: 'Realtime Created' });
    const envelope = await got;
    assert.equal(envelope.payload.id, ev.id);
    assert.equal(envelope.payload.title, 'Realtime Created');
    assert.ok(Number.isInteger(envelope.id));
    await sleep(150);
    assert.equal(otherGot, false);

    const upd = waitFor(sub, 'event:updated');
    await request(app).patch(`/api/events/${ev.id}`).set(bearer(mod.accessToken)).send({ description: 'new' });
    assert.equal((await upd).payload.description, 'new');

    const del = waitFor(sub, 'event:deleted');
    await request(app).delete(`/api/events/${ev.id}`).set(bearer(mod.accessToken));
    assert.equal((await del).payload.id, ev.id);
  });

  test('реєстрація: availability у реальному часі + персональні сповіщення', async () => {
    const ev = await createEvent();
    const viewer = await client(user2.accessToken);
    await viewer.emitWithAck('room:join', `event:${ev.id}`);
    const organizer = await client(mod.accessToken);
    const attendee = await client(user.accessToken);

    const availability = waitFor(viewer, 'event:availability');
    const orgNote = waitFor(organizer, 'notification');
    const userNote = waitFor(attendee, 'notification');
    const res = await request(app).post('/api/tickets').set(bearer(user.accessToken)).send({ eventId: ev.id });
    assert.equal(res.status, 201);

    const av = (await availability).payload;
    assert.deepEqual({ taken: av.taken, capacity: av.capacity, available: av.available }, { taken: 1, capacity: 100, available: 99 });
    const n1 = await orgNote;
    assert.equal(n1.type, 'TICKET');
    assert.equal(n1.title, 'Нова реєстрація');
    assert.equal((await userNote).title, 'Квиток зарезервовано');
    assert.equal((await request(app).get(`/api/events/${ev.id}/availability`)).body.data.taken, 1);
  });

  test('суттєва зміна події сповіщає власників квитків з пріоритетом HIGH; скасування — EVENT_CANCELLED', async () => {
    const ev = await createEvent();
    await request(app).post('/api/tickets').set(bearer(user.accessToken)).send({ eventId: ev.id });
    const attendee = await client(user.accessToken);

    let note = waitFor(attendee, 'notification');
    await request(app).patch(`/api/events/${ev.id}`).set(bearer(mod.accessToken)).send({ startsAt: '2027-02-11T10:00:00Z' });
    const changed = await note;
    assert.equal(changed.type, 'EVENT_UPDATED');
    assert.equal(changed.priority, 'HIGH');

    note = waitFor(attendee, 'notification');
    await request(app).delete(`/api/events/${ev.id}`).set(bearer(mod.accessToken));
    const cancelled = await note;
    assert.equal(cancelled.type, 'EVENT_CANCELLED');
    assert.equal(cancelled.data.eventId, ev.id);
  });

  test('REST сповіщень: список, фільтри, лічильник, прочитання, видалення, ізоляція користувачів', async () => {
    const auth = bearer(user.accessToken);
    const list = await request(app).get('/api/notifications?unread=true').set(auth);
    assert.equal(list.status, 200);
    assert.ok(list.body.data.length > 0);
    assert.ok(list.body.data.every((n) => n.readAt === null && n.userId === user.id));

    const count = (await request(app).get('/api/notifications/unread-count').set(auth)).body.count;
    assert.equal(count, list.body.pagination.total);
    const high = await request(app).get('/api/notifications?priority=HIGH').set(auth);
    assert.ok(high.body.data.every((n) => n.priority === 'HIGH'));

    const id = list.body.data[0].id;
    assert.equal((await request(app).patch(`/api/notifications/${id}/read`).set(bearer(user2.accessToken))).status, 404);
    assert.equal((await request(app).patch(`/api/notifications/${id}/read`).set(auth)).status, 200);
    assert.equal((await request(app).get('/api/notifications/unread-count').set(auth)).body.count, count - 1);

    assert.equal((await request(app).post('/api/notifications/read-all').set(auth)).status, 200);
    assert.equal((await request(app).get('/api/notifications/unread-count').set(auth)).body.count, 0);
    assert.equal((await request(app).delete(`/api/notifications/${id}`).set(bearer(user2.accessToken))).status, 404);
    assert.equal((await request(app).delete(`/api/notifications/${id}`).set(auth)).status, 204);
    assert.equal((await request(app).get('/api/notifications')).status, 401);
  });

  test('розсилка (batch) сповіщень: лише ADMIN, доставляється онлайн-користувачам', async () => {
    const body = { title: 'Технічні роботи', body: 'Сервіс буде недоступний', priority: 'HIGH' };
    assert.equal((await request(app).post('/api/notifications/broadcast').set(bearer(user.accessToken)).send(body)).status, 403);

    const c = await client(user2.accessToken);
    const note = waitFor(c, 'notification');
    const res = await request(app).post('/api/notifications/broadcast').set(bearer(admin.accessToken)).send(body);
    assert.equal(res.status, 201);
    assert.ok(res.body.recipients >= 4);
    const n = await note;
    assert.equal(n.type, 'SYSTEM');
    assert.equal(n.priority, 'HIGH');
  });

  test('presence: онлайн/офлайн оновлення та список', async () => {
    // закриваємо з'єднання з попередніх тестів, щоб користувач був офлайн
    clients.splice(0).forEach((c) => c.close());
    await sleep(300);
    const watcher = await client(admin.accessToken);
    await watcher.emitWithAck('room:join', 'presence');

    const online = waitFor(watcher, 'presence:update');
    const u = await client(user.accessToken);
    assert.deepEqual(await online, { userId: user.id, online: true });

    const list = await watcher.emitWithAck('presence:list');
    assert.ok(list.online.includes(user.id) && list.online.includes(admin.id));
    assert.ok((await request(app).get('/api/presence').set(bearer(admin.accessToken))).body.online.includes(user.id));

    // друга вкладка того ж користувача не дає повторного «online»; офлайн — коли закрито всі з'єднання
    const u2 = await client(user.accessToken);
    let updates = 0;
    watcher.on('presence:update', () => updates++);
    u.close();
    await sleep(200);
    assert.equal(updates, 0);
    const offline = waitFor(watcher, 'presence:update');
    u2.close();
    assert.deepEqual(await offline, { userId: user.id, online: false });
  });

  test('reconnect: клієнт отримує пропущені події через sync', async () => {
    const first = await client(user.accessToken);
    await first.emitWithAck('room:join', 'events');
    const seen = waitFor(first, 'event:created');
    await createEvent({ title: 'Before disconnect' });
    const lastEventId = (await seen).id;
    first.close();

    const missed = await createEvent({ title: 'Missed while offline' }); // подія, поки клієнт офлайн

    const second = await client(user.accessToken);
    await second.emitWithAck('room:join', 'events');
    const res = await second.emitWithAck('sync', { lastEventId });
    assert.equal(res.ok, true);
    const hit = res.events.find((e) => e.name === 'event:created' && e.payload.id === missed.id);
    assert.ok(hit, 'пропущена подія повернулась');
    assert.ok(res.events.every((e) => e.id > lastEventId));
    assert.ok(res.latestEventId >= hit.id);
    assert.equal(res.truncated, false);

    // без lastEventId повертається лише latestEventId
    const fresh = await second.emitWithAck('sync', {});
    assert.deepEqual(fresh.events, []);
    // події кімнат, у яких клієнта немає, не повертаються
    const third = await client(user2.accessToken);
    assert.deepEqual((await third.emitWithAck('sync', { lastEventId: 0 })).events, []);
  });

  test('rate limit WebSocket-подій', async () => {
    const c = await client(user.accessToken);
    let limited = 0;
    for (let i = 0; i < 40; i++) {
      const res = await c.emitWithAck('presence:list');
      if (res.error === 'rate_limited') limited++;
    }
    assert.ok(limited >= 9, `відхилено ${limited}`);
    const c2 = await client(user.accessToken); // інше з'єднання має власний ліміт
    assert.equal((await c2.emitWithAck('presence:list')).ok, true);
  });

  test('спливання access токена закриває з\'єднання подією auth:expired', async () => {
    const short = jwt.sign({ userId: user.id, role: 'USER' }, process.env.JWT_SECRET, { expiresIn: 1 });
    const c = await client(short);
    const expired = waitFor(c, 'auth:expired', 4000);
    const closed = waitFor(c, 'disconnect', 4000);
    await expired;
    assert.equal(await closed, 'io server disconnect');
  });

  test('місткість: реєстрація на подію без вільних місць → 409', async () => {
    const small = (await request(app).post('/api/locations').set(bearer(admin.accessToken))
      .send({ name: 'Tiny', address: 'Tiny st 1', city: 'WsCity', capacity: 1 })).body.data;
    const ev = await createEvent({ locationId: small.id });
    assert.equal((await request(app).post('/api/tickets').set(bearer(user.accessToken)).send({ eventId: ev.id })).status, 201);
    const full = await request(app).post('/api/tickets').set(bearer(user2.accessToken)).send({ eventId: ev.id });
    assert.equal(full.status, 409);
    assert.equal(full.body.error, 'Вільних місць немає');
    assert.equal((await request(app).post('/api/tickets').set(bearer(user2.accessToken)).send({ eventId: 999999 })).status, 404);
  });
});
