# Events — клієнтська частина

React-клієнт для системи управління подіями (серверна частина — у папці `../server`, лабораторні роботи 1–3). Клієнт охоплює лабораторні 4–6.

## Опис проєкту
Застосунок дозволяє переглядати події та реєструватися на них, а модераторам і адміністраторам — керувати подіями, локаціями, тегами та користувачами.
Інтерфейс залежить від ролі користувача (`USER`, `MODERATOR`, `ADMIN`) і повторює правила доступу сервера.

## Функціональність
- ✅ Автентифікація (JWT): вхід, реєстрація, вихід; **refresh-токени з автоматичним оновленням сесії**
- ✅ Захищені маршрути (`ProtectedRoute`) з перевіркою ролей, сторінка 403
- ✅ Панель керування з адаптивною бічною панеллю (висувається на мобільних)
- ✅ CRUD: події, локації, теги, користувачі, квитки (реєстрація на подію та скасування)
- ✅ Форми: React Hook Form + Zod 4, помилки сервера біля полів
- ✅ Клієнтський стан — Zustand (сесія), дані сервера — TanStack Query (кеш, інвалідація)
- ✅ Сповіщення (toast), підтвердження видалення (модальне вікно)
- ✅ Пошук (debounce), фільтри, сортування, пагінація — стан зберігається в адресі
- ✅ Вигляд «картки» / «таблиця», сторінки деталей, хлібні крихти, скелетні індикатори
- ✅ Темна тема, code splitting сторінок панелі
- ✅ **Реальний час (Socket.io):** одне з'єднання на застосунок, сповіщення (toast + дзвіночок), оновлення списків подій/квитків/локацій/тегів без перезавантаження, онлайн-статус користувачів, відновлення пропущених подій після розриву
- ✅ **Інтерактивні компоненти:** модальні вікна й діалог підтвердження (Headless UI), таби, випадний список із пошуком (Combobox), перетягування (dnd-kit, з клавіатури теж), графіки (Recharts), нескінченне прокручування, завантаження зображень з обрізанням, календар (react-day-picker), rich text-редактор (Tiptap), анімація переходів
- ✅ **Оптимізація:** code splitting і lazy loading (сторінки, графіки, редактор, обрізання), ручні chunks для React і маршрутизатора, аналіз пакета, кеш запитів (TanStack Query + збереження публічних даних)
- ✅ **SEO:** метатеги, Open Graph, canonical, `robots.txt`, `sitemap.xml`
- ✅ **CI/CD:** GitHub Actions (lint → тести → збірка → розгортання на Vercel), конфігурації Vercel та Netlify

## Технології
React 19 · TypeScript 6 · Vite 8 · Tailwind CSS 4 · React Router 8 · Axios · React Hook Form · Zod 4 · Zustand · TanStack Query · React Hot Toast · **Socket.io-client · Headless UI 2 · dnd-kit · Recharts · Tiptap · react-day-picker · react-easy-crop · vite-plugin-pwa (Workbox)** · ESLint 10 + Prettier · Vitest + Testing Library

## Встановлення та запуск
Вимоги: Node.js 22.12+ (рекомендовано 24 LTS) і запущена серверна частина (`../server`, порт 3000, виконано `npm run seed`).

```bash
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:3000/api, VITE_SOCKET_URL=http://localhost:3000 (без /api!)
npm run dev              # http://localhost:5173
```

Тестові облікові записи (після `npm run seed` на сервері, пароль `password123`):

| Роль | Email |
|---|---|
| ADMIN | `admin@example.com` |
| MODERATOR | `moderator@example.com` |
| USER | `user@example.com` |

| Скрипт | Призначення |
|---|---|
| `npm run dev` | сервер розробки |
| `npm run build` | перевірка типів і production-збірка |
| `npm run lint` / `npm run format:check` | ESLint / Prettier |
| `npm run typecheck` | лише перевірка типів (`tsc -b`) |
| `npm run format` | форматування Prettier |
| `npm test` | модульні й компонентні тести (Vitest): лабораторні 5–6 |
| `npm run build:analyze` | збірка з картою пакета `stats.html` |
| `npm run preview` | перегляд production-збірки (тут працюють PWA й service worker) |
| `npm run test:integration` | 10 тестів проти **реального** API (див. нижче) |

### Інтеграційні тести
Проганяють сервіси клієнта (разом з interceptors і refresh-токенами) проти запущеного сервера: CRUD, фільтри, права ролей, ротація токенів.
```bash
VITE_INTEGRATION=1 VITE_API_URL=http://localhost:3000/api npm run test:integration
```

## Маршрути та доступ

| Маршрут | Доступ |
|---|---|
| `/`, `/about` | усі |
| `/login`, `/register` | лише гості (автентифікованих перенаправляє на `/dashboard`) |
| `/dashboard`, `/events`, `/events/:id`, `/tickets`, `/calendar`, `/notifications` | автентифіковані |
| `/events/new`, `/events/:id/edit` | MODERATOR, ADMIN (редагувати — лише власні події, ADMIN — усі) |
| `/locations`, `/tags` (+ `new`, `:id/edit`) | MODERATOR, ADMIN (видалення — лише ADMIN) |
| `/users` (+ `new`, `:id/edit`) | ADMIN |

Захист на клієнті — це зручність інтерфейсу. Справжні перевірки виконує сервер (401/403), клієнт лише відображає їх результат.

## Структура проєкту
```
src/
├── components/
│   ├── common/      # Button, Input, Select, Textarea, FormField, Card, Badge, Loading, Skeleton,
│   │                # DataTable, DataGrid, DataList, Pagination, ConfirmDialog, Breadcrumbs, SearchInput …
│   ├── crud/        # FormPage, ResourceListPage, RowActions, FormActions (спільні шаблони CRUD)
│   │                # + Modal, Tabs, SearchableSelect, SortableList, OnlineIndicator, RichText …
│   ├── layout/      # Header, Footer, Layout, DashboardLayout, Sidebar, TopBar
│   ├── events/      # EventCard
│   ├── notifications/ charts/ media/   # NotificationBell, StatsCharts, ImageUploadField
│   └── ProtectedRoute.tsx
├── pages/           # Home, About, Login, Register, Dashboard, Forbidden, NotFound
│   ├── events/ locations/ tags/ users/ tickets/   # списки, форми, деталі
├── stores/          # authStore, presenceStore, uiStore (Zustand)
├── queries/         # createResource (хуки TanStack Query) і хуки сутностей
├── services/        # api.ts (Axios + interceptors + refresh), socket.ts (Socket.io), crud.ts (фабрика), сервіси сутностей
├── schemas/         # Zod-схеми форм
├── hooks/           # useTheme, useFetch, useDebounce, useUrlState, useSocket*, usePresence, useRealtimeSync, useInfiniteScroll
├── realtime/ pwa/   # пакетна інвалідація кешу за подіями сервера; правила кешування service worker
├── types/ utils/ constants/ test/
```
Абсолютні імпорти: `@/` → `src/`. Документація компонентів: [docs/COMPONENTS.md](docs/COMPONENTS.md).

## Ключові архітектурні рішення
- **Два види стану окремо.** Сесія (клієнтський стан) зберігається в `localStorage` (`persist`). Усі дані сервера — у TanStack Query: ключ `['events', 'list', params]` містить параметри запиту, після змін `invalidateQueries` перезавантажує застарілі дані.
- **Фабрики замість дублювання.** `createCrudService` (HTTP) і `createResource` (хуки запитів/мутацій із сповіщеннями та інвалідацією) описують CRUD сутності кількома рядками; `FormPage` і `ResourceListPage` — типові сторінки.
- **Refresh-токени.** Access-токен живе 15 хв; при 401 interceptor тихо оновлює пару токенів і повторює запит. Паралельні 401 ділять один запит на оновлення, бо сервер ротує refresh-токен (повторне використання скасувало б сесію).
- **Помилки сервера біля полів.** `applyServerErrors` переносить `details` відповіді (`{ field, message }`) на поля форми.
- **Зберігання токенів.** Токени в `localStorage` доступні будь-якому JavaScript на сторінці (ризик XSS). Це свідомий компроміс навчального проєкту; у промислових системах refresh-токен тримають в `httpOnly`-кукі.

## Тестові облікові дані
`admin@example.com`, `moderator@example.com`, `user@example.com` — пароль `password123`

