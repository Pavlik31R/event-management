import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getErrorMessage } from '@/services/errors';
import { notificationsService } from '@/services/notifications';
import type { NotificationListParams } from '@/types';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (params: NotificationListParams) => ['notifications', 'list', params] as const,
  unread: ['notifications', 'unread'] as const,
  infinite: (unreadOnly: boolean) => ['notifications', 'infinite', { unreadOnly }] as const,
};

export function useNotifications(params: NotificationListParams) {
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: ({ signal }) => notificationsService.list(params, signal),
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: ({ signal }) => notificationsService.unreadCount(signal),
  });
}

/** Нескінченний список: наступну сторінку завантажуємо, коли користувач дістався кінця */
export function useInfiniteNotifications(unreadOnly: boolean) {
  return useInfiniteQuery({
    queryKey: notificationKeys.infinite(unreadOnly),
    queryFn: ({ pageParam, signal }) =>
      notificationsService.list(
        { page: pageParam, limit: 15, ...(unreadOnly && { unread: 'true' }) },
        signal
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.hasMore ? last.pagination.page + 1 : undefined),
  });
}

function useNotificationMutation<V>(mutationFn: (value: V) => Promise<void>, errorMessage: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
    onError: (error) => toast.error(getErrorMessage(error, errorMessage)),
  });
}

// Обгортки, а не прямі посилання: TanStack Query передає в mutationFn другим аргументом контекст, а сервіс очікує лише id
export const useMarkRead = () =>
  useNotificationMutation(
    (id: number) => notificationsService.markRead(id),
    'Не вдалося позначити сповіщення'
  );
export const useMarkAllRead = () =>
  useNotificationMutation(() => notificationsService.readAll(), 'Не вдалося позначити сповіщення');
export const useDeleteNotification = () =>
  useNotificationMutation(
    (id: number) => notificationsService.remove(id),
    'Не вдалося видалити сповіщення'
  );
