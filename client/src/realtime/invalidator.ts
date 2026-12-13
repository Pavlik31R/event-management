import type { QueryClient, QueryKey } from '@tanstack/react-query';

/**
 * Збирає запити на інвалідацію кешу й виконує їх одним пакетом із невеликою затримкою.
 * Потік подій сервера може бути щільним (розсилка, відновлення після розриву), а кожне оновлення
 * кешу викликає повторний запит; пакетування об'єднує однакові ключі в одне перезавантаження.
 */
export function createBatchedInvalidator(queryClient: QueryClient, delay = 150) {
  const pending = new Map<string, QueryKey>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = () => {
    timer = undefined;
    const keys = [...pending.values()];
    pending.clear();
    for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
  };

  return {
    invalidate(...keys: QueryKey[]) {
      for (const key of keys) pending.set(JSON.stringify(key), key);
      timer ??= setTimeout(flush, delay);
    },
    flush() {
      clearTimeout(timer);
      flush();
    },
    cancel() {
      clearTimeout(timer);
      timer = undefined;
      pending.clear();
    },
  };
}

/** Яку частину кешу скидати при кожній realtime-події сервера (протокол — server/docs/WEBSOCKET.md) */
export const REALTIME_INVALIDATIONS: Record<string, QueryKey[]> = {
  'event:created': [['events'], ['stats']],
  'event:updated': [['events'], ['stats']],
  'event:deleted': [['events'], ['stats'], ['tickets']],
  'event:availability': [['events']],
  'ticket:created': [['events'], ['tickets'], ['stats']],
  'ticket:updated': [['events'], ['tickets'], ['stats']],
  'ticket:deleted': [['events'], ['tickets'], ['stats']],
  'location:created': [['locations']],
  'location:updated': [['locations'], ['events']],
  'location:deleted': [['locations'], ['events']],
  'tag:created': [['tags']],
  'tag:updated': [['tags'], ['events']],
  'tag:deleted': [['tags'], ['events']],
};

/** Забагато пропущених подій: перезавантажуємо все, що залежить від сервера */
export const ALL_REALTIME_KEYS: QueryKey[] = [
  ['events'],
  ['tickets'],
  ['locations'],
  ['tags'],
  ['stats'],
  ['notifications'],
];
