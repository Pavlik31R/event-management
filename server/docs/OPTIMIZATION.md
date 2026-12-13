# Оптимізація роботи з базою даних

Заміри: PostgreSQL 16, 200 000 подій, 400 000 квитків, 2 000 користувачів, `EXPLAIN (ANALYZE)`. Абсолютні значення залежать від машини і коливаються між запусками; важливе співвідношення та зміна плану (`Seq Scan` → `Index Scan`).
Повторити: `scripts/n-plus-one.js` та запити нижче в `psql`.

## 1. Індекси
PostgreSQL **не створює** індекси на зовнішніх ключах автоматично, тому `WHERE organizerId = ?` без індексу — це `Seq Scan`.

| Запит | Без індексу | З індексом |
|---|---|---|
| `Event WHERE organizerId = 777` | Parallel Seq Scan, **33.1 мс** | Bitmap Index Scan, **0.56 мс** |
| `Ticket WHERE userId = 555` | Parallel Seq Scan, **29.0 мс** | Bitmap Index Scan, **0.77 мс** |
| `Event ORDER BY startsAt LIMIT 10 OFFSET 5000` | Sort (top-N heapsort) по всій таблиці, **42.1 мс** | Index Scan, **1.08 мс** |
| `Ticket WHERE eventId AND status <> 'CANCELLED'` (місткість) | Index Scan за unique(eventId,userId), 0.04 мс | Index Only Scan за `(eventId, status)`, 0.05 мс |
| `Event WHERE title ILIKE '%Event 123456 %'` | Seq Scan, **87.8 мс** | GIN trigram, **5.3 мс** |

Додані індекси (`schema.prisma`): `Event(startsAt)`, `Event(organizerId)`, `Event(locationId)`, `Ticket(userId)`, `Ticket(eventId, status)`,
`Notification(userId, readAt)`, `Notification(userId, createdAt)`, `RealtimeEvent` GIN(`rooms`) і `(createdAt)`.
Складений індекс `(eventId, status)` має порядок колонок за найвибірковішою умовою; `(userId, readAt)` обслуговує лічильник непрочитаних.
Індекс для пошуку за підрядком — `prisma/manual/trgm.sql` (власна міграція, розширення `pg_trgm`).

Ціна індексів: кожен `INSERT`/`UPDATE` оновлює всі індекси таблиці, а вони займають місце, тому індексуються лише колонки з реальних запитів.
`OFFSET` великого розміру залишається повільним навіть з індексом (БД мусить пропустити рядки); для стрічок краще курсорна пагінація.

## 2. Проблема N+1 та eager loading (`scripts/n-plus-one.js`, 100 подій з локацією й організатором)
| Підхід | Запитів | Час |
|---|---|---|
| Цикл: подія → окремий запит локації й організатора | 201 | 172 мс |
| `include` (eager loading) | 1–3 | ≈19–30 мс |
| `include` + `relationLoadStrategy: 'join'` | 1 | 18 мс |

Без preview-можливості `relationJoins` Prisma виконувала `include` окремими запитами (3 запити, їх кількість не залежить від N);
з `previewFeatures = ["relationJoins"]` у генераторі використовується один запит із JOIN. У проєкті всі моделі завантажують зв'язки через `include`/`select`
(`src/models/index.js`), а списки подій завжди пагінуються (`limit ≤ 100`).

## 3. Кешування (`src/cache/index.js`)
- Кешуються публічні списки подій (TTL 30 с), локацій і тегів (60 с) та статистика (30 с). Заголовок відповіді `X-Cache: HIT|MISS`.
- Сховище: Redis (якщо задано `REDIS_URL`), інакше пам'ять процесу. Помилка Redis не ламає запит — дані беруться з БД.
- **Інвалідація:** будь-який запис у ресурсі збільшує «версію» префікса (`INCR`), старі ключі стають недосяжними й самі зникають за TTL.
  Зміна локації чи тегу також скидає кеш подій (вони містять ці дані), зміна квитків — кеш статистики.
- Кешуються лише публічні дані: персональні списки (квитки, сповіщення) не кешуються.

## 4. Сирий SQL
`GET /api/stats/overview` (`src/controllers/statsController.js`) рахує підсумки й топ-5 подій одним запитом `GROUP BY` з `FILTER` замість вибірки всіх рядків у JS.

## 5. Інше
- Пул з'єднань: `DB_POOL_MAX` (на безкоштовних БД ліміт з'єднань малий, тому на Render виставлено 5).
- Пошук повільних запитів: `SLOW_QUERY_MS=100` виводить у лог усі запити довші за поріг; далі — `EXPLAIN ANALYZE` у `psql`.
- Журнал realtime-подій очищається щодоби, а повторний запит `sync` використовує GIN-індекс по `rooms`.
