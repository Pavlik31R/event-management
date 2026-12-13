# Документація компонентів

> Лабораторна 4: базові UI-компоненти й розмітка. Лабораторна 5: форми, таблиці, списки, CRUD-шаблони, захист маршрутів (розділи нижче).

Усі компоненти типізовані: пропси розширюють стандартні атрибути елемента (`ComponentProps<'button'>` тощо), тож працюють `onClick`, `disabled`, `aria-*`, `className`.
Імпорт: `import Button from '@/components/common/Button'`.

## UI-компоненти (`components/common`)

### Button
| Проп | Тип | За замовчуванням |
|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'danger' \| 'ghost'` | `'primary'` |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` |
| `isLoading` | `boolean` — вимикає кнопку й показує «Завантаження…» | `false` |

Атрибут `type` за замовчуванням `button` (кнопка не відправляє форму випадково).
```tsx
<Button onClick={save}>Зберегти</Button>
<Button variant="danger" size="sm" isLoading={deleting}>Видалити</Button>
```

### Input
Проп `error?: string` підсвічує поле, показує текст помилки та зв'язує його з полем через `aria-describedby` (потрібен `id`).
`ref` передається як звичайний проп (React 19), тому компонент сумісний з React Hook Form (`{...register('email')}`) без `forwardRef`.
```tsx
<Input id="email" type="email" placeholder="Email" error={errors.email} />
```

### Card
`title?: ReactNode`, `footer?: ReactNode`; решта — вміст картки.
```tsx
<Card title="Технології" footer="Оновлено сьогодні">…</Card>
```

### Badge
`variant`: `'neutral' | 'primary' | 'success' | 'warning' | 'danger'`.
```tsx
<Badge variant="success">Безкоштовно</Badge>
```

### Loading
Індикатор завантаження з `role="status"` (озвучується скрінрідерами). `label` змінює підпис.
```tsx
{isLoading && <Loading label="Завантажуємо події…" />}
```

### ErrorMessage
Блок помилки (`role="alert"`) з необов'язковою кнопкою повтору: `<ErrorMessage message={error} onRetry={reload} />`.

### ErrorBoundary
Перехоплює помилки відтворення дочірніх компонентів і показує `fallback` (за замовчуванням — повідомлення) замість «білого екрана».
`Layout` обгортає ним `<Outlet />` з `key={pathname}`, тому стан скидається при переході на іншу сторінку.
Не ловить помилки в обробниках подій та асинхронному коді (їх обробляють `try/catch` та interceptors).

## Розмітка (`components/layout`)
- **Layout** — каркас сторінок: `Header` + `<Outlet />` у `ErrorBoundary` + `Footer`; підтримує темну тему.
- **Header** — навігація (`NavLink` з активним станом), перемикач теми; на екранах < `md` меню згортається в «бургер».
- **Footer** — контактна інформація з `constants/CONTACT`.

## Предметні компоненти
- **EventCard** (`components/events`) — картка події: час, локація, ціна (`Безкоштовно` для 0), теги. Приймає `event: Event`.

## Хуки
- **useTheme()** → `{ theme, toggleTheme }`. Початкове значення: збережений вибір, інакше системна тема. Перемикає клас `dark` на `<html>` та зберігає вибір у `localStorage`.
- **useFetch(fetcher)** → `{ data, error, isLoading, reload }`. Скасовує запит при розмонтуванні (`AbortController`). `fetcher` має бути стабільним
  (функція поза компонентом або `useCallback`):
  ```tsx
  const load = (signal: AbortSignal) => eventsService.list({ limit: 6 }, signal);
  const { data, error, isLoading, reload } = useFetch(load);
  ```

## Сервіси
- `services/api.ts` — екземпляр Axios (`baseURL` з `VITE_API_URL`, тайм-аут 10 с) з interceptors:
  - запит: додає `Authorization: Bearer <accessToken>` з `localStorage`;
  - відповідь: перетворює будь-яку помилку на `ApiRequestError { message, status, details }` (повідомлення беруться з відповіді сервера `{ error }`,
    для мережевих збоїв і кодів 403/404/429/5xx є запасні тексти); при 401 очищає токен і перенаправляє на `/login` (крім запитів `/auth/*`).
- `services/events.ts` — `eventsService.list(params, signal)`, `eventsService.get(id, signal)`.

## Утиліти
`formatDate`, `formatDateTime`, `formatPrice` (приймає число й рядок: Prisma Decimal приходить рядком), `truncate`, `classNames`.

## Тема Tailwind (`src/index.css`)
- `@custom-variant dark` — варіант `dark:` спрацьовує за класом `.dark` на `<html>`.
- `@theme` — палітра `primary-50…900` (утиліти `bg-primary-600`, `text-primary-600`…) та шрифти `font-sans`, `font-display`.


---

# Лабораторна 5

## Поля форм (`components/common`)
Усі поля розширюють стандартні атрибути елемента, приймають `ref` як звичайний проп (сумісні з `register()` React Hook Form) і проп `error`.

### FormField
`label`, `error?`, `hint?`, `children` — один елемент керування. Створює `id`, зв'язує `<label htmlFor>` з полем і передає йому `id` та `error`.
```tsx
<FormField label="Email" error={errors.email?.message}>
  <Input type="email" {...register('email')} />
</FormField>
```

### Input, Select, Textarea
Підсвічують помилку, показують її під полем (`role="alert"`) і ставлять `aria-invalid` та `aria-describedby`.
```tsx
<FormField label="Локація" error={errors.locationId?.message}>
  <Select {...register('locationId')}>
    <option value="">Оберіть…</option>
    {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
  </Select>
</FormField>
```

## Відображення даних

### DataTable\<T>
| Проп | Опис |
|---|---|
| `columns: Column<T>[]` | `{ key, header, render(row), sortKey?, className? }` |
| `rows`, `getRowId` | дані та ключ рядка |
| `sort`, `onSortChange` | `{ sortBy, order }`; стовпці з `sortKey` стають кнопками, `aria-sort` виставляється автоматично |
| `caption`, `emptyMessage` | підпис для скрінрідерів і повідомлення про порожній список |

Повторний клік по стовпцю змінює напрямок, клік по іншому починає з `asc`. Сортування виконує сервер (`sortBy`, `order`).

### DataGrid\<T> і DataList\<T>
`items`, `getId`, `renderItem`, `emptyMessage`. Grid — адаптивна сітка карток (1/2/3 колонки), List — вертикальний список із роздільниками.
```tsx
<DataGrid items={events} getId={(e) => e.id} renderItem={(e) => <EventCard event={e} />} />
```

### Pagination
`page`, `totalPages`, `onPageChange`, `disabled?`. Показує «вікно» номерів (`1 … 4 5 [6] 7 8 … 20`), `aria-current="page"`; при одній сторінці нічого не рендерить. Логіка вікна — `pageWindow()` в `utils/pagination.ts`.

### Skeleton, TableSkeleton, CardGridSkeleton
Скелетні індикатори (`role="status"`, `aria-busy`) показуються під час першого завантаження (`isPending`).

## Взаємодія

### ConfirmDialog
`open`, `title`, `message`, `confirmLabel?`, `isLoading?`, `onConfirm`, `onCancel`. Модальне вікно (`role="alertdialog"`, `aria-modal`): у фокусі безпечна кнопка «Скасувати», закривається клавішею Escape та кліком по затемненню.

### SearchInput
`value`, `onSearch`, `placeholder?`, `label?`. Викликає `onSearch` після паузи в наборі (debounce 300 мс). Якщо `value` змінилося ззовні (скидання фільтрів, «Назад»), поле оновлюється; відлуння власного пошуку набраний текст не затирає.

### Breadcrumbs і PageHeader
`Breadcrumbs items={[{ label, to? }]}` — елемент без `to` є поточною сторінкою (`aria-current="page"`). `PageHeader` об'єднує заголовок, крихти й кнопки дій.

### StatusBadge
`TicketStatusBadge status` і `RoleBadge role` — кольорові позначки статусу квитка та ролі.

## Шаблони CRUD (`components/crud`)

### ResourceListPage\<T, Q>
Готова сторінка списку: пошук, додаткові фільтри (`filters`), сортування, пагінація, скелет, помилка з повтором, підтвердження видалення. Стан (`page`, `q`, `sortBy`, `order`, фільтри) зберігається в адресі через `useUrlState`.
```tsx
<ResourceListPage<Tag, ListParams>
  title="Теги" createTo="/tags/new"
  useList={tags.useList} useRemove={tags.useRemove}
  defaultSort={{ sortBy: 'name', order: 'asc' }}
  deleteTitle="Видалити тег?" deleteMessage={(t) => `Тег «#${t.name}» буде видалено`}
  columns={({ onDelete }) => [/* Column<Tag>[] */]}
/>
```

### FormPage\<T, P>
Сторінка створення/редагування: якщо в адресі є `:id`, завантажує запис і викликає `update`, інакше `create`; після успіху повертає до списку. Помилки мутації повторно викидаються, щоб форма показала їх біля полів. Підтримує `canEdit(entity)` (інакше 403).

### RowActions, FormActions
Кнопки «Переглянути / Редагувати / Видалити» для рядка та блок «Зберегти / Скасувати» з повідомленням про помилку форми.

## Маршрути та сесія

### ProtectedRoute
`roles?: Role[]`, `children?`. Гостя перенаправляє на `/login`, зберігаючи `state.from`; користувачу з недостатньою роллю показує `ForbiddenPage` (403). Без `children` працює як шаблон-обгортка (`<Outlet />`). `GuestRoute` перенаправляє автентифікованих з `/login` і `/register`.

### authStore (Zustand)
`user`, `accessToken`, `refreshToken`, `login(user, tokens)`, `setTokens(tokens)`, `logout()`. Сесія зберігається в `localStorage` (`auth-storage`). Використовуйте селектори: `useAuthStore(selectUser)`.

## Дані сервера

### createCrudService(path)
`list`, `get`, `create`, `update` (PATCH), `remove` — чисті HTTP-виклики з типами `T` (запис), `P` (дані форми), `Q` (параметри списку).

### createResource(name, service, labels, extraKeys)
Повертає `keys`, `useList`, `useOne`, `useCreate`, `useUpdate`, `useRemove`. Усі запити кешуються за ключем `[name, …]`; після мутації інвалідується префікс `[name]` та `extraKeys`, показується toast. `useList` використовує `keepPreviousData`, тому під час завантаження наступної сторінки таблиця не «блимає».

### Хуки
- **useUrlState(defaults)** → `{ state, update(patch), reset() }`. Стан списку в параметрах адреси: значення за замовчуванням в адресу не потрапляють, зміна фільтра скидає сторінку. `defaults` має бути стабільним об'єктом.
- **useDebounce(value, delay)** — значення із затримкою.
- **applyServerErrors(error, setError, fields)** — переносить `details` помилки сервера на поля форми або показує загальну помилку.

---

# Лабораторна 6

## Реальний час (Socket.io)
Одне з'єднання на весь застосунок. Екземпляр `socket` створюється в `services/socket.ts` поза React (`autoConnect: false`); усе, що належить застосунку, а не сторінці, підключається **один раз** у `DashboardLayout`.

| Хук | Призначення |
|---|---|
| `useSocketConnection()` | відкриває з'єднання після входу, закриває після виходу; перепідключає при зміні токена; оновлює сесію на `auth:expired` та `connect_error: unauthorized` |
| `useSocketEvent(event, handler)` | підписка на подію на час життя компонента; знімає **лише власний** обробник; `useEffectEvent` дає актуальний обробник без повторних підписок |
| `useSocketRoom(room)` | перебування в кімнаті (підрахунок посилань; після reconnect сервіс входить у кімнати заново) |
| `useSocketStatus()` | `connected` / `connecting` / `disconnected` (`useSyncExternalStore`) |
| `useRealtimeSync()` | події `event:*`, `ticket:*`, `location:*`, `tag:*` → пакетна `invalidateQueries` (таблиця `REALTIME_INVALIDATIONS`) |
| `useNotificationsRealtime()` | подія `notification` → toast + оновлення списку; після `connect` список перезавантажується |
| `usePresence()` | список користувачів онлайн (`presence:list`) і зміни (`presence:update`) у `presenceStore` |

Після розриву з'єднання `restoreAfterConnect()` повторно входить у кімнати та просить сервер надіслати пропущені події (`sync { lastEventId }`); якщо їх забагато (`truncated`) — перезавантажуються всі запити.

### OnlineIndicator
`userId`, `showLabel?`. Зелена точка — онлайн, сіра — офлайн або статус невідомий (немає з'єднання). Підпис доступний скрінрідерам навіть без `showLabel`.

### NotificationBell
Без пропсів. Дзвіночок із лічильником непрочитаних (`aria-label`), випадна панель (Headless UI `Popover`), «Прочитати всі», перехід «До події». Лише відображає дані TanStack Query; підписка на сокет — в `useNotificationsRealtime`.

## Інтерактивні компоненти (`components/common`)

### Modal
`isOpen`, `onClose`, `title`, `children`, `size?: 'sm' | 'md' | 'lg'`, `alert?`. Headless UI `Dialog`: портал, утримання фокуса, Escape, блокування прокручування, ARIA. Анімація — `transition` + класи `data-closed:`. `ConfirmDialog` — надбудова над ним (`alert` → `role="alertdialog"`).

### Tabs
`tabs: { key, label, content }[]`, `selectedKey?`, `onChange?(key)`. Без `selectedKey` керує станом сам. Клавіатура: ← →, Home, End. Вміст неактивних вкладок **не монтується** (важкі компоненти, як графіки, створюються лише при відкритті). На Dashboard активна вкладка зберігається в адресі (`?tab=`).

### SearchableSelect
`label`, `options: { value, label }[]`, `value`, `onChange`, `onQueryChange?`, `placeholder?`, `emptyText?`, `isLoading?`. Headless UI `Combobox`. Без `onQueryChange` фільтрує локально, із ним — пошук виконує сервер (варіанти приходять уже відфільтровані). Кнопка «✕» очищає вибір.

### SortableList\<T>
`items`, `getId`, `getLabel`, `renderItem(item, handle)`, `onReorder(items)`. dnd-kit: перетягування за «ручку» (`handle` розгортається на кнопку), `KeyboardSensor` (Пробіл — взяти, стрілки — рух, Пробіл — відпустити, Escape — скасувати), озвучування для скрінрідерів українською. Порядок розділів Dashboard зберігається в `uiStore` (`persist`).

### StatsCharts (`components/charts`)
Recharts: лінійний, стовпчастий і кільцевий графіки; кожен продубльовано візуально прихованою таблицею. Підключається через `lazy` лише на вкладці «Графіки», тому Recharts не потрапляє в початкове завантаження.

### ImageUploadField (`components/media`)
`label`, `currentUrl?`, `onFileChange(file | null)`, `onRemove?`, `aspect?`. Перевірка типу й розміру → вікно обрізання (`react-easy-crop`, окремий chunk) → стиснений JPEG і попередній перегляд (`URL.createObjectURL`, звільняється при заміні). Завантаження на сервер виконує форма при збереженні.

### LazyRichTextEditor / RichText
Редактор Tiptap (ProseMirror) завантажується окремим chunk; поки він вантажиться — звичайне текстове поле. Результат — HTML, який перед показом **санітизується** (`RichText`, DOMPurify). Посилання в редакторі вимкнено (менша поверхня XSS).

### Календар (`pages/CalendarPage`)
`react-day-picker` (українська локаль, тиждень з понеділка): дні з подіями виділено, вибір дня показує події цього дня; події місяця завантажує один запит.

### useInfiniteScroll
`{ hasNextPage, isFetching, fetchNextPage }` → повертає `ref` для елемента-«сторожа» в кінці списку. `IntersectionObserver` із запасом 200 px; використовується на сторінці «Сповіщення» разом з `useInfiniteQuery`.

### PageTransition
`transitionKey` змінюється → CSS-анімація появи (`--animate-page-in`, 200 мс) перезапускається. Вимикається при `prefers-reduced-motion`.

## Кеш і PWA
- `queryClient.ts`: `staleTime` 30 с, `gcTime` 24 год, `networkMode: 'offlineFirst'`; збереження публічних запитів (події, локації, теги) у `localStorage` (`rq-cache`), `buster` = версія застосунку.
- `pwa/runtimeCaching.ts`: `NetworkFirst` для публічного API, `CacheFirst` для зображень. Персональні відповіді (`/api/auth`, `/api/users`, `/api/tickets`, `/api/notifications`) **не кешуються**.
