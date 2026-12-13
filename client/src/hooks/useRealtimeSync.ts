import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ALL_REALTIME_KEYS,
  REALTIME_INVALIDATIONS,
  createBatchedInvalidator,
} from '@/realtime/invalidator';
import { SYNC_RESET, socket } from '@/services/socket';
import { useSocketRoom } from './useSocketRoom';

/**
 * Оновлення списків у реальному часі: сервер повідомляє про зміну, а клієнт не редагує масиви вручну,
 * а позначає відповідні запити застарілими, і TanStack Query перезавантажує ті, що зараз на екрані.
 * Викликається один раз (у DashboardLayout).
 */
export function useRealtimeSync() {
  const queryClient = useQueryClient();
  const [invalidator] = useState(() => createBatchedInvalidator(queryClient));

  useSocketRoom('events');
  useSocketRoom('locations');
  useSocketRoom('tags');

  useEffect(() => {
    const handlers = Object.entries(REALTIME_INVALIDATIONS).map(([event, keys]) => {
      const listener = () => invalidator.invalidate(...keys);
      socket.on(event, listener);
      return [event, listener] as const;
    });
    const onReset = () => invalidator.invalidate(...ALL_REALTIME_KEYS);
    socket.on(SYNC_RESET, onReset);

    return () => {
      handlers.forEach(([event, listener]) => socket.off(event, listener)); // знімаємо лише власні обробники
      socket.off(SYNC_RESET, onReset);
      invalidator.cancel();
    };
  }, [invalidator]);
}
