# Розгортання клієнтської частини (Vercel + GitHub Actions)

Схема: **сервер** (Express + Socket.io + PostgreSQL) працює на Render, **клієнт** (статичний SPA) — на Vercel, а перевірки й розгортання клієнта запускає GitHub Actions (`.github/workflows/deploy.yml`).

```
git push ──► GitHub Actions ──► lint ► test ► build ──► (лише main) vercel deploy ──► CDN Vercel
                                                                     │
                                         браузер ◄───────────────────┘
                                            │  REST  (VITE_API_URL)      ┌──────────────┐
                                            └───────────────────────────►│ Render: API  │
                                               WebSocket (VITE_SOCKET_URL)└──────────────┘
```

## Змінні середовища

| Де | Змінна | Приклад | Навіщо |
|---|---|---|---|
| клієнт (Vercel) | `VITE_API_URL` | `https://my-api.onrender.com/api` | REST-запити (**з** префіксом `/api`) |
| клієнт (Vercel) | `VITE_SOCKET_URL` | `https://my-api.onrender.com` | Socket.io (**без** `/api`, інакше це стане namespace) |
| клієнт (Vercel) | `VITE_SITE_URL` | `https://my-app.vercel.app` | canonical, Open Graph, `sitemap.xml`, `robots.txt` |
| клієнт (Vercel) | `VITE_APP_NAME` | `Events` | назва в інтерфейсі |
| сервер (Render) | `FRONTEND_URL` | `https://my-app.vercel.app` | CORS і CORS Socket.io (одна адреса, **без** `/` в кінці) |

> Змінні `VITE_*` **підставляються під час збірки** і потрапляють у публічний JavaScript, тому секрети в них зберігати не можна. Після зміни будь-якої з них потрібне **повторне розгортання** (Deployments → ⋯ → Redeploy).

## Крок 1. Сервер

Розгорніть сервер за інструкцією [`server/docs/DEPLOY.md`](../../server/docs/DEPLOY.md) і перевірте `https://<api-host>/health`. Тимчасово можна залишити `FRONTEND_URL` будь-яким: його буде змінено в кроці 3.

## Крок 2. Проєкт на Vercel

1. Увійдіть на vercel.com через GitHub → **Add New… → Project** → оберіть репозиторій.
2. **Root Directory:** `client` (репозиторій містить і `server/`).
3. Framework Preset — Vite (визначається сам), Build Command `npm run build`, Output Directory `dist`.
4. **Environment Variables:** `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_SITE_URL`, `VITE_APP_NAME` (значення з таблиці вище). `VITE_SITE_URL` поки невідомий: вкажіть очікувану адресу `https://<назва-проєкту>.vercel.app`, а після першого розгортання за потреби виправте й розгорніть повторно.
5. **Deploy.** Файл `client/vercel.json` уже містить:
   - rewrite усіх шляхів на `/index.html` (без нього пряме відкриття `/events` дасть 404);
   - довге кешування `/assets/*` (імена файлів містять хеш вмісту);
   - `Cache-Control: max-age=0, must-revalidate` для `sw.js` і `manifest.webmanifest` (щоб нова версія застосунку доходила до користувачів);
   - заголовки безпеки (`nosniff`, `X-Frame-Options`, `Referrer-Policy`).

## Крок 3. Зв'язати клієнт із сервером

1. Скопіюйте адресу клієнта (`https://….vercel.app`).
2. У Render → сервіс → Environment: `FRONTEND_URL=<адреса клієнта>` → збережіть (сервіс перезапуститься).
3. Відкрийте клієнт, увійдіть (`admin@example.com` / `password123` після `npm run seed`), у DevTools → Network → **WS** має бути з'єднання `101 Switching Protocols`.

> Сервер дозволяє CORS лише для **однієї** адреси (`FRONTEND_URL`). Тому *preview*-адреси Pull Request-ів на Vercel (`…-git-<гілка>-….vercel.app`) звертатимуться до API з помилкою CORS: перевіряйте API-функціональність на production-адресі.

## Крок 4. CI/CD через GitHub Actions

Робочий процес `.github/workflows/deploy.yml`:

| Подія | Що відбувається |
|---|---|
| Pull Request у `main` (змінено `client/**`) | `npm ci` → `npm run lint` → `npm test` → `npm run build` |
| `push` у `main` | ті самі перевірки, і **лише якщо вони пройшли** — `vercel pull` → `vercel build --prod` → `vercel deploy --prebuilt --prod` |

Одноразове налаштування:

1. **Прив'язати репозиторій до проєкту Vercel.** З **кореня репозиторію** (не з `client/`, бо каталог `client` задано в налаштуваннях проєкту):
   ```bash
   npm install --global vercel
   vercel login
   vercel link          # оберіть свій акаунт і наявний проєкт
   cat .vercel/project.json   # {"orgId": "...", "projectId": "..."}
   ```
2. **Токен:** Vercel → Account Settings → Tokens → Create.
3. **Секрети GitHub:** Settings → Secrets and variables → Actions → New repository secret:
   `VERCEL_TOKEN`, `VERCEL_ORG_ID` (`orgId`), `VERCEL_PROJECT_ID` (`projectId`).
4. **Одна схема розгортання.** Щоб Vercel не розгортав проєкт двічі (власною інтеграцією з GitHub і цим процесом), у `client/vercel.json` вимкнено розгортання з Git (`"git": { "deploymentEnabled": false }`): розгортання з CLI це не стосується. Якщо віддаєте перевагу вбудованій інтеграції Vercel, видаліть цей рядок і завдання `deploy` з workflow, а перевірки лишіть.
5. Зробіть коміт у `main` і відкрийте GitHub → Actions: обидва завдання мають бути зеленими. У підсумку запуску (Summary) видно розмір початкового завантаження.

Каталог `.vercel/` у `.gitignore`, у репозиторій він не потрапляє.

### Альтернатива: Netlify
У `client/netlify.toml` уже є команда збірки, каталог `dist`, rewrite для SPA та заголовки кешування. Netlify → **Add new site → Import an existing project** → репозиторій; змінні `VITE_*` — у Site configuration → Environment variables. Для CI замініть завдання `deploy` на `netlify deploy --prod --dir=client/dist` із секретами `NETLIFY_AUTH_TOKEN` і `NETLIFY_SITE_ID`.

## Перевірка після розгортання

```bash
# SPA-маршрути не дають 404 (rewrite працює)
curl -sI https://<клієнт>/events | head -n 1                 # HTTP/2 200
# Service worker і маніфест не кешуються надовго
curl -sI https://<клієнт>/sw.js | grep -i cache-control      # max-age=0, must-revalidate
# Файли збірки кешуються на рік
curl -sI https://<клієнт>/assets/<будь-який-файл>.js | grep -i cache-control
# SEO-файли згенеровано з VITE_SITE_URL
curl -s https://<клієнт>/robots.txt ; curl -s https://<клієнт>/sitemap.xml
```
Далі: DevTools → Application (service worker, Manifest, **Installability**), Network → Offline → перезавантажити; Lighthouse (режим Navigation, Mobile) — результати вносяться в README.

## Типові проблеми

| Симптом | Причина й рішення |
|---|---|
| 404 при оновленні сторінки `/users` | немає rewrite: перевірте `client/vercel.json`, Root Directory = `client` |
| У консолі `CORS` / `blocked by CORS policy` | `FRONTEND_URL` на сервері не збігається з адресою клієнта (протокол, піддомен, `/` в кінці) |
| Немає WS-з'єднання, статус «Офлайн» | `VITE_SOCKET_URL` містить `/api` або вказує на `http://` при `https://` сторінці; після зміни змінної не було повторного розгортання |
| Запити йдуть на `localhost:3000` | змінні `VITE_*` не задано на Vercel (збірка взяла значення за замовчуванням) |
| Після розгортання бачу стару версію | службовий воркер оновлюється при наступному відкритті; Application → Service Workers → *Update* / *Unregister* |
| Перший запит до API триває ~хвилину | безкоштовний Render «засинає» без запитів (холодний старт); клієнт після пробудження сам відновлює події |
| Зображення подій зникли | файлова система безкоштовного Render тимчасова (див. `server/docs/DEPLOY.md`) |

## Обмеження безкоштовних планів
Vercel Hobby призначений лише для некомерційного використання; Netlify Free має місячний ліміт кредитів. Умови змінюються: перед вибором перевіряйте їх на сайтах платформ.
