# WebSocket API (Socket.io 4)

Клієнт: пакет `socket.io-client` (клієнт Socket.io несумісний із «чистим» `WebSocket`). Демо: `/demo.html`.

## Підключення та автентифікація
```js
import { io } from 'socket.io-client';
const socket = io('https://<host>', { auth: { token: accessToken } });
```
Токен — той самий JWT access-токен, що й для REST. Без валідного токена: подія `connect_error`, `error.message === "unauthorized"`.
Після підключення сервер надсилає `ready { userId, role }`.

**Спливання токена.** Access-токен живе 15 хв. Коли він спливає, сервер надсилає `auth:expired` і закриває з'єднання.
Клієнт оновлює токен (`POST /api/auth/refresh`) і підключається знову. У `socket.io-client` зручно передати `auth` як функцію:
`io(url, { auth: (cb) => cb({ token: currentAccessToken }) })` — тоді при кожному reconnect береться актуальний токен.

## Кімнати (rooms)
| Кімната | Хто входить | Що надходить |
|---|---|---|
| `user:<id>` | автоматично, лише власник | `notification` |
| `admin` | автоматично для ADMIN (інші не можуть) | службові події |
| `events` | `room:join` | `event:created/updated/deleted`, `ticket:*`, `event:availability` для всіх подій |
| `event:<id>` | `room:join` | `event:updated/deleted`, `ticket:*`, `event:availability` для однієї події |
| `locations`, `tags` | `room:join` | `location:*`, `tag:*` |
| `presence` | `room:join` | `presence:update` |

Приєднатися до `user:<чужий id>`, `admin` (не-ADMIN) або довільної кімнати неможливо: `{ ok:false, error:"forbidden_room" }`.

## Події клієнт → сервер (з acknowledgement)
| Подія | Аргументи | Відповідь |
|---|---|---|
| `room:join` | `room: string` | `{ ok:true, room }` або `{ ok:false, error }` |
| `room:leave` | `room: string` | `{ ok:true, room }` |
| `presence:list` | — | `{ ok:true, online:number[] }` |
| `sync` | `{ lastEventId }` | `{ ok, events[], truncated, latestEventId }` |

## Події сервер → клієнт
Realtime-події мають однаковий envelope: `{ id, name, rooms, payload, ts }`, де `id` — порядковий номер у журналі подій.

| Подія | payload |
|---|---|
| `event:created` / `event:updated` | повна подія (з `organizer`, `location`, `tags`) |
| `event:deleted` | `{ id }` |
| `ticket:created` / `ticket:updated` / `ticket:deleted` | `{ id, eventId, userId, status }` |
| `event:availability` | `{ eventId, taken, capacity, available }` — оновлення вільних місць |
| `location:*`, `tag:*` | запис або `{ id }` для `deleted` |
| `presence:update` | `{ userId, online }` (envelope не використовується) |
| `notification` | рядок таблиці `Notification` (див. нижче), без envelope |
| `auth:expired` | — |
| `app:error` | `{ code, event? }`: `rate_limited`, `internal` |

### Сповіщення
`type`: `INFO`, `EVENT_UPDATED`, `EVENT_CANCELLED`, `TICKET`, `SYSTEM`. `priority`: `LOW`, `NORMAL`, `HIGH`.
Сповіщення зберігаються в БД і доставляються онлайн; офлайн-користувач отримує їх через `GET /api/notifications?unread=true`.

| Дія | Кому | Тип / пріоритет |
|---|---|---|
| Нова реєстрація на подію | організатору | TICKET / NORMAL |
| Квиток зарезервовано | учаснику | TICKET / LOW |
| Скасування реєстрації | організатору | TICKET / NORMAL |
| Зміна часу чи місця події | власникам квитків | EVENT_UPDATED / HIGH |
| Зміна назви чи ціни | власникам квитків | EVENT_UPDATED / NORMAL |
| Видалення події | власникам квитків | EVENT_CANCELLED / HIGH |
| `POST /api/notifications/broadcast` (ADMIN) | усім користувачам, пакетами по 500 | INFO або SYSTEM |

REST: `GET /api/notifications`, `GET /unread-count`, `PATCH /:id/read`, `POST /read-all`, `DELETE /:id`.

## Онлайн-статус
Користувач онлайн, поки відкрите хоча б одне його з'єднання (кілька вкладок рахуються як один користувач).
`presence:update` надсилається лише в момент першого підключення і закриття останнього. Поточний стан: `presence:list` або `GET /api/presence`.

## Reconnect і відновлення пропущених подій
Socket.io перепідключається автоматично, але події, надіслані під час розриву, втрачаються. Тому кожна realtime-подія
зберігається в таблиці `RealtimeEvent` (термін зберігання — 24 год) з порядковим `id`.

```js
let lastEventId = 0;
socket.onAny((name, data) => { if (data?.id && data?.rooms) lastEventId = Math.max(lastEventId, data.id); });

socket.on('connect', async () => {
  for (const room of myRooms) await socket.emitWithAck('room:join', room);   // кімнати не зберігаються між з'єднаннями
  const res = await socket.emitWithAck('sync', { lastEventId });
  res.events.forEach(apply);                                                 // у порядку зростання id
  if (res.truncated) reloadFromRest();                                       // > 500 пропущених подій
});
```
`sync` повертає лише події кімнат, у яких клієнт перебуває на момент виклику (тому спочатку `room:join`).
Сповіщення та `presence:update` через `sync` не відновлюються: для них використовуйте REST.
Після «засинання» сервісу на безкоштовному хостингу сценарій той самий: клієнт перепідключається, коли сервіс прокинеться.

## Обмеження частоти
Не більше `WS_RATE_LIMIT` (за замовчуванням 30) подій від одного з'єднання за 10 с. Зайві пакети відкидаються, клієнт отримує
`{ ok:false, error:"rate_limited" }` в acknowledgement або `app:error`.

## Горизонтальне масштабування
Якщо задано `REDIS_URL`, підключається `@socket.io/redis-adapter`: `io.to(room).emit` з одного екземпляра доходить до клієнтів на всіх інших,
а `fetchSockets()` (presence) бачить з'єднання всіх екземплярів. Балансувальник має використовувати **sticky sessions**:
при HTTP long-polling запити одного клієнта мусять потрапляти на той самий екземпляр. Альтернатива — `transports: ['websocket']` на клієнті.
