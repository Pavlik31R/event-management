/**
 * Правила кешування service worker (Workbox). Функції urlPattern вбудовуються в згенерований sw.js,
 * тому вони самодостатні: не посилаються на змінні поза собою.
 *
 * Кешуються лише ПУБЛІЧНІ дані: події, локації, теги та завантажені зображення. Персональні відповіді
 * (/api/auth, /api/users, /api/tickets, /api/notifications …) не кешуються взагалі: після виходу з акаунта
 * вони б залишилися на пристрої.
 */
export const runtimeCaching = [
  {
    // Публічні списки та картки: спершу мережа, а якщо її немає чи вона повільна (4 с) — збережена відповідь
    urlPattern: ({ url }: { url: URL }) =>
      /^\/api\/(events|locations|tags)(\/\d+(\/availability)?)?\/?$/.test(url.pathname),
    handler: 'NetworkFirst' as const,
    options: {
      cacheName: 'api-public',
      networkTimeoutSeconds: 4,
      expiration: { maxEntries: 60, maxAgeSeconds: 24 * 60 * 60 },
      cacheableResponse: { statuses: [200] },
    },
  },
  {
    // Завантажені зображення не змінюються (кожне має власний id): спершу кеш
    urlPattern: ({ url }: { url: URL }) => /^\/api\/files\/\d+\/?$/.test(url.pathname),
    handler: 'CacheFirst' as const,
    options: {
      cacheName: 'uploads',
      expiration: { maxEntries: 60, maxAgeSeconds: 30 * 24 * 60 * 60 },
      cacheableResponse: { statuses: [0, 200] }, // 0 — «непрозора» відповідь <img> з іншого origin
    },
  },
];
