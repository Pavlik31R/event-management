import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import toast from 'react-hot-toast';
import type { CrudService } from '@/services/crud';
import { getErrorMessage } from '@/services/errors';
import type { ListParams } from '@/types';

interface Labels {
  created: string;
  updated: string;
  deleted: string;
}

/**
 * Фабрика хуків TanStack Query для сутності. Усі запити кешуються за ключем [name, ...],
 * а після будь-якої зміни інвалідується весь префікс [name] (та extraKeys), тож списки й картки
 * перезавантажуються з сервера — сервер лишається єдиним джерелом істини.
 */
export function createResource<T, P, Q extends object = ListParams>(
  name: string,
  service: CrudService<T, P, Q>,
  labels: Labels,
  extraKeys: QueryKey[] = []
) {
  const keys = {
    all: [name] as const,
    list: (params?: Q) => [name, 'list', params ?? {}] as const,
    detail: (id: number) => [name, 'detail', id] as const,
  };

  function useInvalidate() {
    const queryClient = useQueryClient();
    return (id?: number) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.all }),
        ...extraKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        ...(id !== undefined ? [queryClient.invalidateQueries({ queryKey: keys.detail(id) })] : []),
      ]);
  }

  function useList(params?: Q) {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: ({ signal }) => service.list(params, signal),
      placeholderData: keepPreviousData, // під час завантаження наступної сторінки лишається попередня
    });
  }

  function useOne(id: number | undefined) {
    return useQuery({
      queryKey: keys.detail(id ?? 0),
      queryFn: ({ signal }) => service.get(id as number, signal),
      enabled: id !== undefined && !Number.isNaN(id),
    });
  }

  function useCreate() {
    const invalidate = useInvalidate();
    return useMutation({
      mutationFn: (payload: P) => service.create(payload),
      onSuccess: async () => {
        await invalidate();
        toast.success(labels.created);
      },
      onError: (error) => toast.error(getErrorMessage(error, 'Не вдалося створити запис')),
    });
  }

  function useUpdate() {
    const invalidate = useInvalidate();
    return useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: Partial<P> }) =>
        service.update(id, payload),
      onSuccess: async (_data, { id }) => {
        await invalidate(id);
        toast.success(labels.updated);
      },
      onError: (error) => toast.error(getErrorMessage(error, 'Не вдалося зберегти зміни')),
    });
  }

  function useRemove() {
    const invalidate = useInvalidate();
    return useMutation({
      mutationFn: (id: number) => service.remove(id),
      onSuccess: async () => {
        await invalidate();
        toast.success(labels.deleted);
      },
      onError: (error) => toast.error(getErrorMessage(error, 'Не вдалося видалити запис')),
    });
  }

  return { keys, useList, useOne, useCreate, useUpdate, useRemove };
}
