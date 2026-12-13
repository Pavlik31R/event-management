import api from './api';
import type { ItemResponse, ListParams, PaginatedResponse } from '@/types';

/**
 * Типовий REST-сервіс сутності: список, один запис, створення, оновлення, видалення.
 * Сервіс лише виконує HTTP-запити; кешем і станом завантаження займається TanStack Query.
 * T — тип запису, P — тип даних форми, Q — параметри списку (пагінація, пошук, фільтри).
 */
export function createCrudService<T, P, Q extends object = ListParams>(path: string) {
  return {
    async list(params?: Q, signal?: AbortSignal) {
      const { data } = await api.get<PaginatedResponse<T>>(path, { params, signal });
      return data;
    },
    async get(id: number, signal?: AbortSignal) {
      const { data } = await api.get<ItemResponse<T>>(`${path}/${id}`, { signal });
      return data.data;
    },
    async create(payload: P) {
      const { data } = await api.post<ItemResponse<T>>(path, payload);
      return data.data;
    },
    async update(id: number, payload: Partial<P>) {
      const { data } = await api.patch<ItemResponse<T>>(`${path}/${id}`, payload);
      return data.data;
    },
    async remove(id: number) {
      await api.delete(`${path}/${id}`);
    },
  };
}

export type CrudService<T, P, Q extends object = ListParams> = ReturnType<
  typeof createCrudService<T, P, Q>
>;
