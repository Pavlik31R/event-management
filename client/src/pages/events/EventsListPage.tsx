import { useState } from 'react';
import { Link } from 'react-router';
import Button from '@/components/common/Button';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import DataGrid from '@/components/common/DataGrid';
import DataTable, { type Column } from '@/components/common/DataTable';
import EmptyState from '@/components/common/EmptyState';
import ErrorMessage from '@/components/common/ErrorMessage';
import PageHeader from '@/components/common/PageHeader';
import Pagination from '@/components/common/Pagination';
import SearchInput from '@/components/common/SearchInput';
import Select from '@/components/common/Select';
import { CardGridSkeleton, TableSkeleton } from '@/components/common/Skeleton';
import Badge from '@/components/common/Badge';
import RowActions from '@/components/crud/RowActions';
import EventCard from '@/components/events/EventCard';
import { useUrlState } from '@/hooks/useUrlState';
import { events, locations, tags } from '@/queries';
import { selectUser, useAuthStore } from '@/stores/authStore';
import type { Event, EventListParams } from '@/types';
import { canManageEvent, formatDateTime, formatPrice, isStaff, startOfToday } from '@/utils';

const DEFAULTS = {
  q: '',
  tag: '',
  locationId: '',
  sortBy: 'startsAt',
  order: 'asc',
  upcoming: '',
  view: 'grid',
  page: '1',
};

const SORT_OPTIONS = [
  { value: 'startsAt:asc', label: 'Дата: спочатку найближчі' },
  { value: 'startsAt:desc', label: 'Дата: спочатку найдальші' },
  { value: 'price:asc', label: 'Ціна: від найдешевших' },
  { value: 'price:desc', label: 'Ціна: від найдорожчих' },
  { value: 'title:asc', label: 'Назва: А → Я' },
];

export default function EventsListPage() {
  const user = useAuthStore(selectUser);
  const { state, update, reset } = useUrlState(DEFAULTS);
  const [toDelete, setToDelete] = useState<Event | null>(null);

  const page = Number(state.page) || 1;
  const isGrid = state.view === 'grid';
  const params: EventListParams = {
    page,
    limit: isGrid ? 9 : 10,
    sortBy: state.sortBy,
    order: state.order === 'desc' ? 'desc' : 'asc',
    ...(state.q && { q: state.q }),
    ...(state.tag && { tag: state.tag }),
    ...(state.locationId && { locationId: Number(state.locationId) }),
    ...(state.upcoming === '1' && { from: startOfToday() }),
  };

  const { data, isPending, isError, error, refetch, isFetching } = events.useList(params);
  const tagOptions = tags.useList({ limit: 100, sortBy: 'name' }).data?.data ?? [];
  const locationOptions = locations.useList({ limit: 100, sortBy: 'name' }).data?.data ?? [];
  const remove = events.useRemove();

  const hasFilters = Boolean(state.q || state.tag || state.locationId || state.upcoming);

  const columns: Column<Event>[] = [
    {
      key: 'title',
      header: 'Назва',
      sortKey: 'title',
      render: (e) => (
        <Link to={`/events/${e.id}`} className="font-medium hover:text-primary-600 hover:underline">
          {e.title}
        </Link>
      ),
    },
    {
      key: 'startsAt',
      header: 'Початок',
      sortKey: 'startsAt',
      render: (e) => formatDateTime(e.startsAt),
    },
    { key: 'location', header: 'Локація', render: (e) => `${e.location.name}, ${e.location.city}` },
    {
      key: 'price',
      header: 'Ціна',
      sortKey: 'price',
      render: (e) =>
        Number(e.price) === 0 ? <Badge variant="success">Безкоштовно</Badge> : formatPrice(e.price),
    },
    { key: 'organizer', header: 'Організатор', render: (e) => e.organizer.name },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (e) => (
        <RowActions
          viewTo={`/events/${e.id}`}
          {...(canManageEvent(user, e) && {
            editTo: `/events/${e.id}/edit`,
            onDelete: () => setToDelete(e),
          })}
        />
      ),
    },
  ];

  const confirmDelete = () => {
    if (!toDelete) return;
    remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) });
  };

  return (
    <div>
      <PageHeader
        title="Події"
        breadcrumbs={[{ label: 'Панель', to: '/dashboard' }, { label: 'Події' }]}
        actions={
          isStaff(user) && (
            <Link to="/events/new">
              <Button>Створити подію</Button>
            </Link>
          )
        }
      />

      <section
        aria-label="Пошук і фільтри"
        className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="sm:col-span-2 lg:col-span-4">
          <SearchInput
            value={state.q}
            onSearch={(q) => update({ q })}
            placeholder="Пошук за назвою чи описом…"
            label="Пошук подій"
          />
        </div>
        <Select
          aria-label="Тег"
          value={state.tag}
          onChange={(e) => update({ tag: e.target.value })}
        >
          <option value="">Усі теги</option>
          {tagOptions.map((tag) => (
            <option key={tag.id} value={tag.name}>
              #{tag.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Локація"
          value={state.locationId}
          onChange={(e) => update({ locationId: e.target.value })}
        >
          <option value="">Усі локації</option>
          {locationOptions.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Сортування"
          value={`${state.sortBy}:${state.order}`}
          onChange={(e) => {
            const [sortBy = 'startsAt', order = 'asc'] = e.target.value.split(':');
            update({ sortBy, order });
          }}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={state.upcoming === '1'}
              onChange={(e) => update({ upcoming: e.target.checked ? '1' : '' })}
            />
            Лише майбутні
          </label>
          <div role="group" aria-label="Вигляд" className="flex gap-1">
            <Button
              size="sm"
              variant={isGrid ? 'primary' : 'secondary'}
              aria-pressed={isGrid}
              onClick={() => update({ view: 'grid' })}
            >
              Картки
            </Button>
            <Button
              size="sm"
              variant={isGrid ? 'secondary' : 'primary'}
              aria-pressed={!isGrid}
              onClick={() => update({ view: 'table' })}
            >
              Таблиця
            </Button>
          </div>
        </div>
      </section>

      {isPending && (isGrid ? <CardGridSkeleton /> : <TableSkeleton />)}
      {isError && <ErrorMessage message={error.message} onRetry={() => void refetch()} />}

      {data && data.data.length === 0 && (
        <EmptyState title="Подій не знайдено">
          {hasFilters && (
            <Button variant="secondary" onClick={reset}>
              Скинути фільтри
            </Button>
          )}
        </EmptyState>
      )}

      {data && data.data.length > 0 && (
        <div className={isFetching ? 'opacity-70 transition-opacity' : undefined}>
          {isGrid ? (
            <DataGrid
              items={data.data}
              getId={(e) => e.id}
              renderItem={(e) => (
                <EventCard
                  event={e}
                  to={`/events/${e.id}`}
                  actions={
                    canManageEvent(user, e) && (
                      <RowActions editTo={`/events/${e.id}/edit`} onDelete={() => setToDelete(e)} />
                    )
                  }
                />
              )}
            />
          ) : (
            <DataTable
              caption="Список подій"
              columns={columns}
              rows={data.data}
              getRowId={(e) => e.id}
              sort={{ sortBy: state.sortBy, order: state.order === 'desc' ? 'desc' : 'asc' }}
              onSortChange={({ sortBy, order }) => update({ sortBy, order })}
            />
          )}
          <p className="mt-3 text-center text-sm text-gray-500">
            Знайдено: {data.pagination.total}
          </p>
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            onPageChange={(p) => update({ page: String(p) })}
          />
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Видалити подію?"
        message={`Подію «${toDelete?.title ?? ''}» буде видалено разом з усіма реєстраціями. Цю дію не можна скасувати.`}
        isLoading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
