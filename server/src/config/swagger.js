import swaggerJsdoc from 'swagger-jsdoc';

const err = (description) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

const listParams = [
  { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
  { in: 'query', name: 'limit', schema: { type: 'integer', default: 10, maximum: 100 } },
  { in: 'query', name: 'q', schema: { type: 'string' }, description: 'Пошук за текстовими полями' },
  { in: 'query', name: 'sortBy', schema: { type: 'string' } },
  { in: 'query', name: 'order', schema: { type: 'string', enum: ['asc', 'desc'] } },
];
const idParam = [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }];
const sec = [{ bearerAuth: [] }];

// Генерує документацію стандартних CRUD-ресурсів: secured = { list, get, create, update, remove } (true — потрібен токен)
function crudPaths(tag, path, secured, { filters = [], body }) {
  const base = (s, summary, extra = {}) => ({
    tags: [tag],
    summary,
    ...(secured[s] && { security: sec }),
    responses: {
      ...extra,
      ...(secured[s] && { 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' } }),
    },
  });
  const jsonBody = { required: true, content: { 'application/json': { schema: body } } };
  return {
    [`/api/${path}`]: {
      get: { ...base('list', `Список (${tag}) з пагінацією, пошуком і фільтрами`, { 200: { description: 'Успіх: { data, pagination }' } }), parameters: [...listParams, ...filters] },
      post: { ...base('create', `Створення (${tag})`, { 201: { description: 'Створено' }, 400: { $ref: '#/components/responses/ValidationError' }, 409: err('Конфлікт (унікальність або зв\'язки)') }), requestBody: jsonBody },
    },
    [`/api/${path}/{id}`]: {
      get: { ...base('get', `Один запис (${tag})`, { 200: { description: 'Успіх' }, 404: err('Не знайдено') }), parameters: idParam },
      put: { ...base('update', `Оновлення (${tag})`, { 200: { description: 'Оновлено' }, 400: { $ref: '#/components/responses/ValidationError' }, 404: err('Не знайдено') }), parameters: idParam, requestBody: jsonBody },
      patch: { ...base('update', `Часткове оновлення (${tag})`, { 200: { description: 'Оновлено' }, 400: { $ref: '#/components/responses/ValidationError' }, 404: err('Не знайдено') }), parameters: idParam, requestBody: jsonBody },
      delete: { ...base('remove', `Видалення (${tag})`, { 204: { description: 'Видалено' }, 404: err('Не знайдено'), 409: err('Є пов\'язані записи') }), parameters: idParam },
    },
  };
}

const q = (name, schema, description) => ({ in: 'query', name, schema, ...(description && { description }) });
const obj = (properties, required = []) => ({ type: 'object', required, properties });

const paths = {
  ...crudPaths('Users', 'users', { list: 1, get: 1, create: 1, update: 1, remove: 1 }, {
    filters: [q('role', { type: 'string', enum: ['USER', 'MODERATOR', 'ADMIN'] })],
    body: obj({ email: { type: 'string' }, name: { type: 'string' }, password: { type: 'string', minLength: 8 }, role: { type: 'string', enum: ['USER', 'MODERATOR', 'ADMIN'] } }, ['email', 'name', 'password']),
  }),
  ...crudPaths('Locations', 'locations', { create: 1, update: 1, remove: 1 }, {
    filters: [q('city', { type: 'string' })],
    body: obj({ name: { type: 'string' }, address: { type: 'string' }, city: { type: 'string' }, capacity: { type: 'integer' } }, ['name', 'address', 'city', 'capacity']),
  }),
  ...crudPaths('Tags', 'tags', { create: 1, update: 1, remove: 1 }, { body: obj({ name: { type: 'string' } }, ['name']) }),
  ...crudPaths('Events', 'events', { create: 1, update: 1, remove: 1 }, {
    filters: [
      q('locationId', { type: 'integer' }), q('organizerId', { type: 'integer' }), q('tag', { type: 'string' }),
      q('minPrice', { type: 'number' }), q('maxPrice', { type: 'number' }),
      q('from', { type: 'string', format: 'date-time' }, 'Початок події не раніше'), q('to', { type: 'string', format: 'date-time' }, 'Початок події не пізніше'),
    ],
    body: obj({
      title: { type: 'string' }, description: { type: 'string' }, startsAt: { type: 'string', format: 'date-time' },
      endsAt: { type: 'string', format: 'date-time' }, price: { type: 'number' }, locationId: { type: 'integer' },
      organizerId: { type: 'integer', description: 'За замовчуванням — поточний користувач' }, tagIds: { type: 'array', items: { type: 'integer' } },
    }, ['title', 'startsAt', 'endsAt', 'locationId']),
  }),
  ...crudPaths('Tickets', 'tickets', { list: 1, get: 1, create: 1, update: 1, remove: 1 }, {
    filters: [q('eventId', { type: 'integer' }), q('userId', { type: 'integer' }), q('status', { type: 'string', enum: ['RESERVED', 'PAID', 'CANCELLED'] })],
    body: obj({ eventId: { type: 'integer' }, status: { type: 'string', enum: ['RESERVED', 'PAID', 'CANCELLED'] } }, ['eventId']),
  }),
  '/api/notifications': {
    get: { tags: ['Notifications'], summary: 'Мої сповіщення (пагінація, фільтри)', security: sec, parameters: [
      ...listParams.slice(0, 2), q('unread', { type: 'string', enum: ['true', 'false'] }),
      q('type', { type: 'string', enum: ['INFO', 'EVENT_UPDATED', 'EVENT_CANCELLED', 'TICKET', 'SYSTEM'] }),
      q('priority', { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH'] }),
    ], responses: { 200: { description: 'Успіх' }, 401: { $ref: '#/components/responses/Unauthorized' } } },
  },
  '/api/notifications/unread-count': {
    get: { tags: ['Notifications'], summary: 'Кількість непрочитаних', security: sec, responses: { 200: { description: '{ count }' }, 401: { $ref: '#/components/responses/Unauthorized' } } },
  },
  '/api/notifications/read-all': {
    post: { tags: ['Notifications'], summary: 'Позначити всі прочитаними', security: sec, responses: { 200: { description: '{ updated }' } } },
  },
  '/api/notifications/broadcast': {
    post: { tags: ['Notifications'], summary: 'Розсилка всім користувачам пакетами (ADMIN)', security: sec,
      requestBody: { required: true, content: { 'application/json': { schema: obj({ title: { type: 'string' }, body: { type: 'string' }, priority: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH'] }, type: { type: 'string', enum: ['INFO', 'SYSTEM'] } }, ['title', 'body']) } } },
      responses: { 201: { description: '{ recipients }' }, 403: { $ref: '#/components/responses/Forbidden' } } },
  },
  '/api/notifications/{id}/read': {
    patch: { tags: ['Notifications'], summary: 'Позначити прочитаним', security: sec, parameters: idParam, responses: { 200: { description: 'Успіх' }, 404: err('Не знайдено (або чуже сповіщення)') } },
  },
  '/api/notifications/{id}': {
    delete: { tags: ['Notifications'], summary: 'Видалити сповіщення', security: sec, parameters: idParam, responses: { 204: { description: 'Видалено' }, 404: err('Не знайдено') } },
  },
  '/api/events/{id}/availability': {
    get: { tags: ['Events'], summary: 'Вільні місця на подію (для відновлення стану після reconnect)', parameters: idParam, responses: { 200: { description: '{ data: { eventId, taken, capacity, available } }' }, 404: err('Не знайдено') } },
  },
  '/api/presence': {
    get: { tags: ['Realtime'], summary: 'Ідентифікатори користувачів онлайн', security: sec, responses: { 200: { description: '{ online: number[] }' } } },
  },
  '/api/stats/overview': {
    get: { tags: ['Realtime'], summary: 'Статистика (сирий SQL + кеш 30 с), MODERATOR/ADMIN', security: sec, responses: { 200: { description: '{ totals, topEvents }' }, 403: { $ref: '#/components/responses/Forbidden' } } },
  },
  '/health': { get: { tags: ['Realtime'], summary: 'Перевірка стану сервісу (для хостингу)', responses: { 200: { description: '{ status: "ok" }' } } } },
  '/metrics': { get: { tags: ['Realtime'], summary: 'Метрики Prometheus (Bearer METRICS_TOKEN)', responses: { 200: { description: 'text/plain' }, 401: err('Невірний токен') } } },
  '/api/audit-logs': {
    get: { tags: ['Audit'], summary: 'Журнал дій користувачів (ADMIN)', security: sec, parameters: listParams, responses: { 200: { description: 'Успіх' }, 403: { $ref: '#/components/responses/Forbidden' } } },
  },
};

export const swaggerSpecs = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Event Management API',
      version: '3.0.0',
      description: 'REST API + WebSocket (Socket.io) системи управління подіями. Опис WebSocket-подій: docs/WEBSOCKET.md. Аутентифікація: JWT (access 15 хв) + refresh токени з ротацією. Натисніть Authorize і вставте accessToken.',
    },
    servers: [{ url: 'http://localhost:3000', description: 'Development server' }],
    tags: ['Authentication', 'Users', 'Events', 'Locations', 'Tags', 'Tickets', 'Notifications', 'Files', 'Realtime', 'Audit'].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: {
        Error: { type: 'object', properties: { error: { type: 'string', example: 'Опис помилки' }, details: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } } } } },
      },
      responses: {
        ValidationError: err('Помилка валідації (400). Поле details містить список помилок'),
        Unauthorized: err('Токен відсутній, недійсний або прострочений (401)'),
        Forbidden: err('Недостатньо прав (403)'),
        TooManyRequests: err('Перевищено ліміт запитів (429)'),
      },
    },
  },
  apis: ['./src/routes/*.js'],
});
