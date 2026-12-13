// Демо-клієнт: логін -> підключення з JWT -> кімнати -> журнал подій. Підтримує reconnect із sync.
const $ = (id) => document.getElementById(id);
const log = (...a) => { $('log').textContent += `${new Date().toLocaleTimeString()}  ${a.join(' ')}\n`; $('log').scrollTop = 1e9; };
const status = (on) => { $('status').textContent = on ? '● online' : '● offline'; $('status').style.color = on ? 'green' : 'crimson'; };

let tokens = null, socket = null, lastEventId = 0;
const rooms = new Set();

async function api(path, options = {}) {
  const res = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(tokens && { Authorization: `Bearer ${tokens.accessToken}` }) } });
  return res.json();
}

async function refreshTokens() {
  const res = await api('/api/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken: tokens.refreshToken }) });
  tokens = res.tokens;
}

function connect() {
  socket?.close();
  // auth як функція: при кожному (пере)підключенні береться актуальний токен
  socket = io({ auth: (cb) => cb({ token: tokens.accessToken }) });

  socket.on('connect', async () => {
    status(true); log('connected', socket.id);
    for (const room of rooms) await socket.emitWithAck('room:join', room); // повторна підписка на кімнати
    if (lastEventId) {
      const res = await socket.emitWithAck('sync', { lastEventId });
      log(`sync: відновлено ${res.events.length} подій${res.truncated ? ' (забагато — перезавантажте дані через REST)' : ''}`);
      res.events.forEach((e) => { lastEventId = Math.max(lastEventId, e.id); log('[replay]', e.name, JSON.stringify(e.payload)); });
    }
  });
  socket.on('disconnect', (reason) => { status(false); log('disconnected:', reason); });
  socket.on('auth:expired', async () => { log('токен спливає — оновлюю'); await refreshTokens(); connect(); });
  socket.on('connect_error', async (err) => {
    log('connect_error:', err.message);
    if (err.message === 'unauthorized' && tokens) { await refreshTokens().catch(() => {}); }
  });
  socket.on('app:error', (e) => log('app:error', JSON.stringify(e)));
  socket.on('notification', (n) => log(`🔔 [${n.priority}] ${n.title}: ${n.body}`));
  socket.on('presence:update', (p) => log('presence', JSON.stringify(p)));
  socket.onAny((name, data) => {
    if (data?.id && data?.rooms) { lastEventId = Math.max(lastEventId, data.id); log(name, JSON.stringify(data.payload)); }
  });
}

$('login').onclick = async () => {
  const res = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: $('email').value, password: $('password').value }) });
  if (!res.tokens) return log('login error:', res.error);
  tokens = res.tokens; log('logged in as', res.user.email, `(${res.user.role})`); connect();
};
$('disconnect').onclick = () => socket?.close();
document.querySelectorAll('[data-room]').forEach((b) => (b.onclick = async () => {
  const room = b.dataset.room; const res = await socket.emitWithAck('room:join', room);
  if (res.ok) rooms.add(room); log('join', room, JSON.stringify(res));
}));
$('joinEvent').onclick = async () => {
  const room = `event:${$('eventId').value}`; const res = await socket.emitWithAck('room:join', room);
  if (res.ok) rooms.add(room); log('join', room, JSON.stringify(res));
};
$('presenceList').onclick = async () => log('online:', JSON.stringify((await socket.emitWithAck('presence:list')).online));
$('unread').onclick = async () => log('unread:', JSON.stringify(await api('/api/notifications/unread-count')));
