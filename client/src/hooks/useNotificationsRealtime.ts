import { useQueryClient } from '@tanstack/react-query';
import { showNotificationToast } from '@/components/notifications/notify';
import { notificationKeys } from '@/queries/notifications';
import type { AppNotification } from '@/types';
import { useSocketEvent } from './useSocketEvent';

/**
 * Персональні сповіщення в реальному часі. Сервер надсилає подію notification в особисту кімнату
 * користувача (user:<id>, вхід автоматичний). Сповіщення зберігаються в БД, тому після кожного
 * (пере)підключення список перезавантажується: так відновлюються пропущені під час розриву.
 * Викликається один раз (у DashboardLayout), щоб не дублювати спливаючі повідомлення.
 */
export function useNotificationsRealtime() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });

  useSocketEvent<AppNotification>('notification', (notification) => {
    showNotificationToast(notification);
    void refresh();
  });
  useSocketEvent('connect', () => void refresh());
}
