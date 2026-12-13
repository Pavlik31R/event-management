import { io } from 'socket.io-client';
// Запуск: node scripts/ws-demo.mjs (сервер має працювати; адреса змінюється через API_URL, дані — після npm run seed)
const B = process.env.API_URL ?? 'http://localhost:3000';
const post = async (path, body, token, method = 'POST') => {
  const r = await fetch(`${B}/api${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) });
  return r.json().catch(() => ({}));
};
const login = async (email) => (await post('/auth/login', { email, password: 'password123' })).tokens.accessToken;
const wait = (s, name, ms = 3000) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout ' + name)), ms); s.once(name, (d) => { clearTimeout(t); res(d); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const conn = async (token) => { const s = io(B, { auth: { token }, forceNew: true }); await wait(s, 'ready'); return s; };
const short = (o) => JSON.stringify(o).slice(0, 170);

const locationId = (await (await fetch(`${B}/api/locations`)).json()).data[0].id; // перша локація зі списку
const [adminT, modT, userT] = await Promise.all(['admin@example.com', 'moderator@example.com', 'user@example.com'].map(login));

console.log('### 1. Підключення без токена');
const bad = io(B, { auth: {}, reconnection: false, forceNew: true });
console.log('connect_error:', (await wait(bad, 'connect_error')).message); bad.close();

console.log('\n### 2. Кімнати');
let lastId = 0;
const user = await conn(userT);
user.onAny((name, d) => { if (d?.id && d?.rooms) lastId = Math.max(lastId, d.id); }); // клієнт запам'ятовує id останньої події
console.log('room:join events      ->', short(await user.emitWithAck('room:join', 'events')));
console.log('room:join admin       ->', short(await user.emitWithAck('room:join', 'admin')));
console.log('room:join user:1      ->', short(await user.emitWithAck('room:join', 'user:1')));

console.log('\n### 3. Realtime: модератор створює подію через REST, користувач у кімнаті events отримує її');
const mod = await conn(modT);
const got = wait(user, 'event:created');
const ev = (await post('/events', { title: 'WebSocket Live', startsAt: '2027-05-01T10:00:00Z', endsAt: '2027-05-01T12:00:00Z', price: 50, locationId }, modT)).data;
const env = await got;
console.log('event:created ->', short({ id: env.id, name: env.name, rooms: env.rooms, title: env.payload.title }));

console.log('\n### 4. Реєстрація: сповіщення організатору та оновлення вільних місць');
await user.emitWithAck('room:join', `event:${ev.id}`);
const note = wait(mod, 'notification'); const avail = wait(user, 'event:availability');
await post('/tickets', { eventId: ev.id }, userT);
const n = await note; const av = await avail;
console.log('notification (організатору) ->', short({ type: n.type, priority: n.priority, title: n.title, body: n.body }));
console.log('event:availability ->', short(av.payload));

console.log('\n### 5. Зміна часу події: сповіщення власнику квитка з пріоритетом HIGH');
const n2p = wait(user, 'notification');
await post(`/events/${ev.id}`, { startsAt: '2027-05-02T10:00:00Z' }, modT, 'PATCH');
const n2 = await n2p;
console.log('notification ->', short({ type: n2.type, priority: n2.priority, title: n2.title }));

console.log('\n### 6. Онлайн-статус');
const admin = await conn(adminT);
await admin.emitWithAck('room:join', 'presence');
const upd = wait(admin, 'presence:update');
const user2 = await conn(userT); // перша вкладка user вже підключена -> оновлення не буде
const p1 = await Promise.race([upd.then(() => 'отримано'), sleep(400).then(() => 'немає (користувач уже онлайн)')]);
console.log('друга вкладка того ж користувача, presence:update:', p1);
console.log('presence:list ->', short(await admin.emitWithAck('presence:list')));
user2.close();
const off = wait(admin, 'presence:update');
mod.close();
console.log('модератор закрив з\'єднання, presence:update ->', short(await off));
const on = wait(admin, 'presence:update');
const mod2 = await conn(modT);
console.log('модератор повернувся, presence:update ->', short(await on));
mod2.close();

console.log('\n### 7. Reconnect і відновлення пропущених подій');
console.log('lastEventId на клієнті перед розривом:', lastId);
user.close(); await sleep(300);
const missed = (await post('/events', { title: 'Створено поки клієнт офлайн', startsAt: '2027-06-01T10:00:00Z', endsAt: '2027-06-01T12:00:00Z', locationId }, modT)).data;
const back = await conn(userT);
await back.emitWithAck('room:join', 'events');
const sync = await back.emitWithAck('sync', { lastEventId: lastId });
console.log(`sync { lastEventId: ${lastId} } -> подій: ${sync.events.length}, truncated: ${sync.truncated}`);
for (const e of sync.events) console.log('  replay:', e.id, e.name, e.payload.title ?? '');

console.log('\n### 8. Rate limit WebSocket-подій (ліміт 30 за 10 с)');
const spam = await conn(userT);
let limited = 0, okc = 0;
for (let i = 0; i < 40; i++) { const r = await spam.emitWithAck('presence:list'); r.error === 'rate_limited' ? limited++ : okc++; }
console.log(`із 40 запитів прийнято ${okc}, відхилено ${limited}`);

[back, spam, mod, admin].forEach((s) => s.close());
process.exit(0);
