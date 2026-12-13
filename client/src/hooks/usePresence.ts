import { useEffect } from 'react';
import { socket } from '@/services/socket';
import { usePresenceStore } from '@/stores/presenceStore';
import { useSocketEvent } from './useSocketEvent';
import { useSocketRoom } from './useSocketRoom';

interface PresenceUpdate {
  userId: number;
  online: boolean;
}

/**
 * Онлайн-статус користувачів. Сервер надсилає presence:update лише в момент першого підключення
 * та закриття останнього з'єднання користувача (кілька вкладок рахуються як один користувач).
 * Викликається один раз (у DashboardLayout).
 */
export function usePresence() {
  useSocketRoom('presence');

  const loadList = () => {
    void socket.emitWithAck('presence:list').then((res: { ok: boolean; online: number[] }) => {
      if (res.ok) usePresenceStore.getState().setOnline(res.online);
    });
  };

  useEffect(() => {
    if (socket.connected) loadList();
  }, []);

  useSocketEvent('connect', loadList); // після (пере)підключення беремо актуальний список
  useSocketEvent('disconnect', () => usePresenceStore.getState().reset()); // статус невідомий
  useSocketEvent<PresenceUpdate>('presence:update', ({ userId, online }) =>
    usePresenceStore.getState().update(userId, online)
  );
}
