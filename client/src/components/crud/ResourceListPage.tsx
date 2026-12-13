import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import Button from '@/components/common/Button';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import DataTable, { type Column } from '@/components/common/DataTable';
import EmptyState from '@/components/common/EmptyState';
import ErrorMessage from '@/components/common/ErrorMessage';
import PageHeader from '@/components/common/PageHeader';
import Pagination from '@/components/common/Pagination';
import SearchInput from '@/components/common/SearchInput';
import { TableSkeleton } from '@/components/common/Skeleton';
import { useUrlState } from '@/hooks/useUrlState';
import type { ListParams, PaginatedResponse } from '@/types';

type UrlValues = Record<string, string>;

interface ResourceListPageProps<T extends { id: number }, Q extends ListParams> {
  title: string;
  /** Підпис у хлібних крихтах (за замовчуванням title) */
  createTo?: string;
  createLabel?: string;
  useList: (params: Q) => UseQueryResult<PaginatedResponse<T>>;
  useRemove: () => UseMutationResult<void, Error, number>;
  columns: (actions: { onDelete: (row: T) => void }) => Column<T>[];
  defaultSort: { sortBy: string; order: 'asc' | 'desc' };
  searchPlaceholder?: string;
  /** Додаткові фільтри в адресі (наприклад, role) та їх відображення */
  extraDefaults?: UrlValues;
  buildParams?: (state: UrlValues) => Partial<Q>;
  filters?: (ctx: { state: UrlValues; update: (patch: UrlValues) => void }) => ReactNode;
  deleteTitle: string;
  deleteMessage: (row: T) => string;
  limit?: number;
}

/**
 * Типова сторінка списку: пошук, фільтри, сортування за заголовками, пагінація (стан у адресі),
 * скелет під час завантаження, помилка з повтором і підтвердження видалення.
 */
export default function ResourceListPage<T extends { id: number }, Q extends ListParams>({
  title,
  createTo,
  createLabel = 'Додати',
  useList,
  useRemove,
  columns,
  defaultSort,
  searchPlaceholder = 'Пошук…',
  extraDefaults,
  buildParams,
  filters,
  deleteTitle,
  deleteMessage,
  limit = 10,
}: ResourceListPageProps<T, Q>) {
  const defaults = useMemo<UrlValues>(
    () => ({
      q: '',
      sortBy: defaultSort.sortBy,
      order: defaultSort.order,
      page: '1',
      ...extraDefaults,
    }),
    [defaultSort.sortBy, defaultSort.order, extraDefaults]
  );
  const { state, update } = useUrlState(defaults);
  const [toDelete, setToDelete] = useState<T | null>(null);

  const page = Number(state.page) || 1;
  const order = state.order === 'desc' ? 'desc' : 'asc';
  const params = {
    page,
    limit,
    sortBy: state.sortBy,
    order,
    ...(state.q && { q: state.q }),
    ...buildParams?.(state),
  } as Q;

  const { data, isPending, isError, error, refetch, isFetching } = useList(params);
  const remove = useRemove();

  const confirmDelete = () => {
    if (!toDelete) return;
    remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) });
  };

  return (
    <div>
      <PageHeader
        title={title}
        breadcrumbs={[{ label: 'Панель', to: '/dashboard' }, { label: title }]}
        actions={
          createTo && (
            <Link to={createTo}>
              <Button>{createLabel}</Button>
            </Link>
          )
        }
      />

      <section aria-label="Пошук і фільтри" className="mb-4 grid gap-3 sm:grid-cols-2">
        <SearchInput
          value={state.q ?? ''}
          onSearch={(q) => update({ q })}
          placeholder={searchPlaceholder}
          label={`Пошук: ${title}`}
        />
        {filters?.({ state, update })}
      </section>

      {isPending && <TableSkeleton />}
      {isError && <ErrorMessage message={error.message} onRetry={() => void refetch()} />}

      {data &&
        (data.data.length === 0 && page > 1 ? (
          <EmptyState title="На цій сторінці записів немає">
            <Button variant="secondary" onClick={() => update({ page: '1' })}>
              До першої сторінки
            </Button>
          </EmptyState>
        ) : (
          <div className={isFetching ? 'opacity-70 transition-opacity' : undefined}>
            <DataTable
              caption={title}
              columns={columns({ onDelete: setToDelete })}
              rows={data.data}
              getRowId={(row) => row.id}
              sort={{ sortBy: state.sortBy ?? defaultSort.sortBy, order }}
              onSortChange={({ sortBy, order: nextOrder }) => update({ sortBy, order: nextOrder })}
            />
            <p className="mt-3 text-center text-sm text-gray-500">
              Знайдено: {data.pagination.total}
            </p>
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onPageChange={(p) => update({ page: String(p) })}
            />
          </div>
        ))}

      <ConfirmDialog
        open={toDelete !== null}
        title={deleteTitle}
        message={toDelete ? deleteMessage(toDelete) : ''}
        isLoading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
