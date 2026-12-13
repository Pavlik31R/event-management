import { useEffect } from 'react';
import { refreshSession } from '@/services/api';
import { connectSocket, disconnectSocket, resetRealtimeState } from '@/services/socket';
import { useAuthStore } from '@/stores/authStore';
import { useSocketEvent } from './useSocketEvent';

/**
 * Керує життєвим циклом з'єднання. Викликається ОДИН раз (у DashboardLayout): з'єднання належить
 * застосунку, а не окремому компоненту. Вхід відкриває з'єднання, вихід закриває, а зміна токена
 * (оновлення сесії) перепідключає з новим.
 */
export function useSocketConnection() {
  const token = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    if (!token) {
      resetRealtimeState();
      return;
    }
    connectSocket(token);
    return disconnectSocket;
  }, [token]);

  // Сервер закриває з'єднання, коли спливає access-токен (подія auth:expired), а за недійсного токена
  // відмовляє в підключенні (connect_error: unauthorized). В обох випадках оновлюємо сесію: нова пара токенів
  // змінює `token`, і ефект вище перепідключає сокет.
  const renew = () => {
    refreshSession().catch(() => useAuthStore.getState().logout());
  };
  useSocketEvent('auth:expired', renew);
  useSocketEvent<Error>('connect_error', (error) => {
    if (error.message === 'unauthorized') renew();
  });
}
