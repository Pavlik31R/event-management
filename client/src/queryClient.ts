import { QueryClient, type QueryKey } from '@tanstack/react-query';
import type { Persister } from '@tanstack/react-query-persist-client';
import { ApiRequestError } from '@/services/errors';

const DAY = 24 * 60 * 60 * 1000;

/** Помилки 4xx (валідація, права, «не знайдено») повторювати марно, тож повтор лише при мережевих збоях і 5xx */
export const shouldRetry = (failureCount: number, error: unknown) => {
  if (error instanceof ApiRequestError && error.status !== null && error.status < 500) return false;
  return failureCount < 1;
};

/**
 * Кеш запитів на клієнті (TanStack Query):
 * - staleTime 30 с: дані вважаються свіжими й не запитуються повторно при поверненні на сторінку;
 * - gcTime 24 год: невикористані запити лишаються в кеші (потрібно для збереження в localStorage);
 * - networkMode offlineFirst: запити виконуються й без мережі, тому service worker може відповісти з кешу.
 */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: DAY,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
        networkMode: 'offlineFirst',
      },
    },
  });

/**
 * Зберігаються лише публічні дані (події, локації, теги): після перезавантаження чи відкриття без мережі
 * застосунок одразу показує їх, а свіжі підвантажує у фоні. Персональні дані (квитки, сповіщення,
 * користувачі, статистика) на диск не потрапляють.
 */
export const PERSISTED_ROOTS = ['events', 'locations', 'tags'];
export const isPersistable = (queryKey: QueryKey) => PERSISTED_ROOTS.includes(String(queryKey[0]));

export const persistOptions = (persister: Persister) => ({
  persister,
  maxAge: DAY,
  buster: __APP_VERSION__, // нова версія застосунку скидає збережений кеш (формат даних міг змінитися)
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: QueryKey; state: { status: string } }) =>
      query.state.status === 'success' && isPersistable(query.queryKey),
  },
});
