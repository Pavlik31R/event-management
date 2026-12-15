# Event Management — повний проєкт

Єдиний репозиторій курсу: серверна частина (лабораторні 1–3) і клієнтська частина (лабораторні 4–6).

```
event-management/
├── server/     # Node.js 24 · Express 5 · Prisma 7 · PostgreSQL · JWT · Socket.io  (лабораторні 1–3)
├── client/     # React 19 · TypeScript · Vite · Tailwind CSS 4 · Zustand · TanStack Query (лабораторні 4–5)
└── reports/    # звіти lab1…lab6
```

## Швидкий старт
Термінал 1 — сервер (потрібен PostgreSQL; деталі в `server/README.md`):
```bash
cd server
npm install
cp .env.example .env              # вкажіть DATABASE_URL та секрети JWT
npx prisma migrate dev --name init
npx prisma generate
npm run seed
npm run dev                       # http://localhost:3000/api-docs
```
Термінал 2 — клієнт:
```bash
cd client
npm install
cp .env.example .env              # VITE_API_URL і VITE_SOCKET_URL (без /api)
npm run dev                       # http://localhost:5173
```
Клієнт ходить на `VITE_API_URL` (за замовчуванням `http://localhost:3000/api`), а сервер дозволяє CORS для `FRONTEND_URL` (за замовчуванням `http://localhost:5173`).

## Стан лабораторних
| Лабораторна | Тема | Де | Тести |
|---|---|---|---|
| 01 | Backend, CRUD, PostgreSQL, Prisma | `server/` | — |
| 02 | Автентифікація, ролі, файли, Swagger | `server/` | `server`: `npm test` (39) |
| 03 | WebSocket, сповіщення, оптимізація БД, деплой | `server/` | `server`: `npm test` |
| 04 | React-проєкт: Vite, TypeScript, Tailwind, Router, Axios | `client/` | — |
| 05 | Автентифікація, захищені маршрути, CRUD, форми, Zustand, TanStack Query | `client/` | `client`: `npm test` + `npm run test:integration` (10) |
| 06 | Реальний час, розширені компоненти, оптимізація, PWA, SEO, CI/CD, розгортання | `client/`, `.github/` | `client`: `npm test` |

Звіти — у `reports/` (`lab1-report.md` … `lab6-report.md`): 


## Розгортання
Сервер — Render ([server/docs/DEPLOY.md](server/docs/DEPLOY.md)), клієнт — Vercel ([client/docs/DEPLOY.md](client/docs/DEPLOY.md)), перевірки й розгортання клієнта — GitHub Actions (`.github/workflows/deploy.yml`).

| Клієнт | *(адреса Vercel)* |
| API / Swagger | *(адреса Render)* `/api-docs` |
