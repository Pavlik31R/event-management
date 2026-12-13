import api from './api';
import type { AppNotification, NotificationListParams, PaginatedResponse } from '@/types';

export const notificationsService = {
  async list(params?: NotificationListParams, signal?: AbortSignal) {
    const { data } = await api.get<PaginatedResponse<AppNotification>>('/notifications', {
      params,
      signal,
    });
    return data;
  },
  async unreadCount(signal?: AbortSignal) {
    const { data } = await api.get<{ count: number }>('/notifications/unread-count', { signal });
    return data.count;
  },
  async markRead(id: number) {
    await api.patch(`/notifications/${id}/read`);
  },
  async readAll() {
    await api.post('/notifications/read-all');
  },
  async remove(id: number) {
    await api.delete(`/notifications/${id}`);
  },
};
