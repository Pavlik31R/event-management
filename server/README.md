# Event Management API (лабораторні роботи 01–03)

Node.js 24 LTS · Express 5 · PostgreSQL · Prisma 7 · JWT · Argon2id · Socket.io 4 · Redis  · Swagger · node:test

## Запуск
```bash
npm install
cp .env.example .env            # згенеруйте JWT_SECRET і REFRESH_TOKEN_SECRET:
node -p "require('node:crypto').randomBytes(32).toString('hex')"
npx prisma migrate dev --name init
npx prisma generate             # у Prisma 7 генерація не запускається автоматично
npm run seed                    # admin@/moderator@/user@example.com, пароль password123
npm run dev                     # API: http://localhost:3000/api-docs, WebSocket-демо: /demo.html
```
Redis : `REDIS_URL=redis://localhost:6379` у `.env` — спільний кеш і Socket.io-адаптер для кількох екземплярів.

## Тести
```bash
cp .env.test.example .env.test  # окрема БД, наприклад event_test
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/event_test?schema=public" npx prisma migrate deploy
npm test                        # 39 тестів (+2 для Redis пропускаються)
npm run test:redis              # потрібен запущений Redis
```
Покриття: автентифікація, ролі та власність, файли, пагінація/пошук/фільтри, **WebSocket** (JWT-автентифікація, кімнати, трансляція змін,
сповіщення, presence, відновлення подій після reconnect, rate limit, спливання токена), кеш, статистика, метрики, Redis-адаптер.

## Лабораторна 03: що реалізовано
|---|---|---|
| 1 | Socket.io на Express, кімнати, realtime для подій, сповіщення | `src/socket/`, `src/realtime/`, `src/controllers/index.js` |
| 1 | Оптимізація запитів, деплой | `docs/OPTIMIZATION.md`, `docs/DEPLOY.md`, `render.yaml` |
| 2 | JWT-автентифікація сокетів, автозакриття при спливанні токена | `src/socket/index.js` |
| 2 | Сповіщення: типи, пріоритети, БД, REST, batch-розсилка | `src/services/notifications.js`, `notificationController.js` |
| 2 | Realtime для подій, квитків (вільні місця), локацій, тегів | `src/controllers/index.js`, `services/availability.js` |
| 2 | Онлайн-статус | `src/socket/presence.js` |
| 2 | Reconnect з відновленням пропущених подій | таблиця `RealtimeEvent`, подія `sync` |
| 2 | Індекси, eager loading, кешування | `schema.prisma`, `src/models/`, `src/cache/` |
| 3 | Redis-адаптер, Redis-кеш | `attachRedisAdapter`, `src/cache/index.js` |
| 3 | Rate limiting WebSocket-подій | `src/socket/rateLimit.js` |
| 3 | Метрики (Prometheus), моніторинг | `src/metrics.js`, `GET /metrics` |
| 3 | Документація WebSocket API; опис автомасштабування | `docs/WEBSOCKET.md`, `docs/DEPLOY.md` |

Не реалізовано (рівень 3): черги фонових задач (BullMQ). Також не виконано сам деплой: інструкція та `render.yaml` підготовлені.

## Документація
- REST: Swagger UI `/api-docs`
- WebSocket: [docs/WEBSOCKET.md](docs/WEBSOCKET.md)
- Оптимізація БД: [docs/OPTIMIZATION.md](docs/OPTIMIZATION.md)
- Розгортання: [docs/DEPLOY.md](docs/DEPLOY.md)
