import toast from 'react-hot-toast';
import type { AppNotification } from '@/types';

export const TYPE_ICONS: Record<AppNotification['type'], string> = {
  INFO: 'ℹ️',
  EVENT_UPDATED: '✏️',
  EVENT_CANCELLED: '🚫',
  TICKET: '🎫',
  SYSTEM: '📢',
};

/** Спливаюче повідомлення про нове сповіщення: пріоритетні показуються довше */
export function showNotificationToast(
  notification: Pick<AppNotification, 'type' | 'priority' | 'title' | 'body'>
) {
  const isHigh = notification.priority === 'HIGH';
  toast(`${notification.title}: ${notification.body}`, {
    icon: isHigh ? '⚠️' : TYPE_ICONS[notification.type],
    duration: isHigh ? 8000 : 4000,
  });
}
