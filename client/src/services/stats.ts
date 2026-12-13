import api from './api';
import type { StatsOverview } from '@/types';

export const statsService = {
  /** Загальна статистика для панелі керування (лише MODERATOR і ADMIN) */
  async overview(signal?: AbortSignal) {
    const { data } = await api.get<StatsOverview>('/stats/overview', { signal });
    return data;
  },
};
