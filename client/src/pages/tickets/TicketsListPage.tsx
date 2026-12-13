import { useState } from 'react';
import { Link } from 'react-router';
import Button from '@/components/common/Button';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import DataTable, { type Column } from '@/components/common/DataTable';
import EmptyState from '@/components/common/EmptyState';
import ErrorMessage from '@/components/common/ErrorMessage';
import PageHeader from '@/components/common/PageHeader';
import Pagination from '@/components/common/Pagination';
import SearchableSelect from '@/components/common/SearchableSelect';
import Select from '@/components/common/Select';
import { TableSkeleton } from '@/components/common/Skeleton';
import { TicketStatusBadge } from '@/components/common/StatusBadge';
import { events, tickets, useCancelTicket } from '@/queries';
import { useDebounce } from '@/hooks/useDebounce';
import { useUrlState } from '@/hooks/useUrlState';
import { selectUser, useAuthStore } from '@/stores/authStore';
import type { TicketStatus, TicketWithRelations } from '@/types';
import { formatDateTime } from '@/utils';

const DEFAULTS = { status: '', eventId: '', sortBy: 'createdAt', order: 'desc', page: '1' };

export default function TicketsListPage() {
  const user = useAuthStore(selectUser);
  const isAdmin = user?.role === 'ADMIN';
  const { state, update } = useUrlState(DEFAULTS);
  const [toDelete, setToDelete] = useState<TicketWithRelations | null>(null);

  // Фільтр за подією: пошук виконує сервер (параметр q), а вже обрану подію підвантажуємо за id, щоб показати її назву
  const [eventQuery, setEventQuery] = useState('');
  const debouncedEventQuery = useDebounce(eventQuery.trim());
  const eventChoices = events.useList({
    limit: 10,
    sortBy: 'startsAt',
    ...(debouncedEventQuery && { q: debouncedEventQuery }),
  });
  const selectedEvent = events.useOne(state.eventId ? Number(state.eventId) : undefined);

  const page = Number(state.page) || 1;
  const order = state.order === 'asc' ? 'asc' : 'desc';
  const { data, isPending, isError, error, refetch } = tickets.useList({
    page,
    limit: 10,
    sortBy: state.sortBy,
    order,
    ...(state.status && { status: state.status as TicketStatus }),
    ...(state.eventId && { eventId: Number(state.eventId) }),
  });
  const cancel = useCancelTicket();
  const remove = tickets.useRemove();

  const columns: Column<TicketWithRelations>[] = [
    {
      key: 'event',
      header: 'Подія',
      render: (t) => (
        <Link
          to={`/events/${t.event.id}`}
          className="font-medium hover:text-primary-600 hover:underline"
        >
          {t.event.title}
        </Link>
      ),
    },
    { key: 'startsAt', header: 'Дата події', render: (t) => formatDateTime(t.event.startsAt) },
    ...(isAdmin
      ? [{ key: 'user', header: 'Учасник', render: (t: TicketWithRelations) => t.user.name }]
      : []),
    { key: 'status', header: 'Статус', render: (t) => <TicketStatusBadge status={t.status} /> },
    {
      key: 'createdAt',
      header: 'Оформлено',
      sortKey: 'createdAt',
      render: (t) => formatDateTime(t.createdAt),
    },
    {
      key: 'actions',
      header: '',
      render: (t) => (
        <div className="flex justify-end gap-2">
          {t.status !== 'CANCELLED' && (
            <Button
              size="sm"
              variant="secondary"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate(t.id)}
            >
              Скасувати
            </Button>
          )}
          <Button size="sm" variant="danger" onClick={() => setToDelete(t)}>
            Видалити
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={isAdmin ? 'Усі квитки' : 'Мої квитки'}
        breadcrumbs={[{ label: 'Панель', to: '/dashboard' }, { label: 'Квитки' }]}
        actions={
          <Link to="/events">
            <Button variant="secondary">До подій</Button>
          </Link>
        }
      />

      <div className="mb-4 grid max-w-2xl gap-3 sm:grid-cols-2">
        <Select
          aria-label="Статус"
          value={state.status}
          onChange={(e) => update({ status: e.target.value })}
        >
          <option value="">Усі статуси</option>
          <option value="RESERVED">Заброньовано</option>
          <option value="PAID">Оплачено</option>
          <option value="CANCELLED">Скасовано</option>
        </Select>
        <SearchableSelect
          label="Подія"
          placeholder="Усі події — почніть вводити назву"
          value={
            state.eventId
              ? {
                  value: Number(state.eventId),
                  label: selectedEvent.data?.title ?? `Подія №${state.eventId}`,
                }
              : null
          }
          options={(eventChoices.data?.data ?? []).map((e) => ({ value: e.id, label: e.title }))}
          onChange={(option) => update({ eventId: option ? String(option.value) : '' })}
          onQueryChange={setEventQuery}
          isLoading={eventChoices.isFetching}
        />
      </div>

      {isPending && <TableSkeleton />}
      {isError && <ErrorMessage message={error.message} onRetry={() => void refetch()} />}
      {data && data.data.length === 0 && (
        <EmptyState title="Квитків поки немає">
          <Link to="/events" className="text-primary-600 hover:underline">
            Знайти подію та зареєструватися
          </Link>
        </EmptyState>
      )}
      {data && data.data.length > 0 && (
        <>
          <DataTable
            caption="Квитки"
            columns={columns}
            rows={data.data}
            getRowId={(t) => t.id}
            sort={{ sortBy: state.sortBy, order }}
            onSortChange={({ sortBy, order: next }) => update({ sortBy, order: next })}
          />
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            onPageChange={(p) => update({ page: String(p) })}
          />
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Видалити квиток?"
        message={`Запис про реєстрацію на «${toDelete?.event.title ?? ''}» буде видалено.`}
        isLoading={remove.isPending}
        onConfirm={() =>
          toDelete && remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) })
        }
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
