import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import Badge from '@/components/common/Badge';
import Button from '@/components/common/Button';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ErrorMessage from '@/components/common/ErrorMessage';
import PageHeader from '@/components/common/PageHeader';
import DataTable, { type Column } from '@/components/common/DataTable';
import RichText from '@/components/common/RichText';
import Skeleton from '@/components/common/Skeleton';
import Tabs from '@/components/common/Tabs';
import toast from 'react-hot-toast';
import { useSocketEvent } from '@/hooks/useSocketEvent';
import { TicketStatusBadge } from '@/components/common/StatusBadge';
import { events, tickets, useAvailability, useCancelTicket } from '@/queries';
import { selectUser, useAuthStore } from '@/stores/authStore';
import type { RealtimeEnvelope, TicketWithRelations } from '@/types';
import { canManageEvent, formatDateTime, formatPrice } from '@/utils';

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

const participantColumns: Column<TicketWithRelations>[] = [
  { key: 'name', header: 'Учасник', render: (t) => t.user.name },
  { key: 'email', header: 'Email', render: (t) => t.user.email },
  { key: 'status', header: 'Статус', render: (t) => <TicketStatusBadge status={t.status} /> },
  { key: 'createdAt', header: 'Зареєстровано', render: (t) => formatDateTime(t.createdAt) },
];

/** Вкладка «Учасники»: монтується лише коли її відкрито, тож запит до сервера виконується за потреби */
function ParticipantsTab({ eventId }: { eventId: number }) {
  const { data, isPending, isError, error } = tickets.useList({
    eventId,
    limit: 50,
    sortBy: 'createdAt',
    order: 'desc',
  });
  if (isPending) return <Skeleton className="h-24 w-full" />;
  if (isError) return <ErrorMessage message={error.message} />;
  return (
    <DataTable
      caption="Учасники події"
      columns={participantColumns}
      rows={data.data}
      getRowId={(t) => t.id}
      emptyMessage="Реєстрацій поки немає"
    />
  );
}

export default function EventDetailPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const navigate = useNavigate();
  const user = useAuthStore(selectUser);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data: event, isPending, isError, error, refetch } = events.useOne(eventId);
  const availability = useAvailability(eventId);
  // Квиток поточного користувача на цю подію (унікальна пара eventId + userId)
  const myTickets = tickets.useList({ eventId, userId: user?.id, limit: 1 });
  const myTicket = myTickets.data?.data[0];

  const register = tickets.useCreate();
  const cancel = useCancelTicket();
  const remove = events.useRemove();

  // Подію видалили в іншому вікні чи іншим користувачем: повідомляємо й повертаємо до списку
  useSocketEvent<RealtimeEnvelope<{ id: number }>>('event:deleted', (envelope) => {
    if (envelope.payload.id !== eventId || !remove.isIdle) return;
    toast.error('Цю подію щойно видалено');
    navigate('/events');
  });

  if (isPending) {
    return (
      <div className="space-y-4" role="status" aria-busy="true" aria-label="Завантаження">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (isError) return <ErrorMessage message={error.message} onRetry={() => void refetch()} />;

  const canManage = canManageEvent(user, event);
  const isPast = new Date(event.endsAt) < new Date();
  const available = availability.data?.available;
  const soldOut = available !== undefined && available <= 0;

  return (
    <div>
      <PageHeader
        title={event.title}
        breadcrumbs={[
          { label: 'Панель', to: '/dashboard' },
          { label: 'Події', to: '/events' },
          { label: event.title },
        ]}
        actions={
          canManage && (
            <>
              <Link to={`/events/${event.id}/edit`}>
                <Button variant="secondary">Редагувати</Button>
              </Link>
              <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                Видалити
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {event.imageUrl && (
            <img
              src={event.imageUrl}
              alt={`Обкладинка: ${event.title}`}
              className="aspect-video w-full rounded-lg object-cover"
            />
          )}
          <Tabs
            tabs={[
              {
                key: 'info',
                label: 'Інформація',
                content: (
                  <section
                    aria-label="Інформація про подію"
                    className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900"
                  >
                    {event.description && (
                      <RichText
                        html={event.description}
                        className="mb-6 text-gray-700 dark:text-gray-300"
                      />
                    )}
                    <dl className="grid gap-4 sm:grid-cols-2">
                      <Info label="Початок">{formatDateTime(event.startsAt)}</Info>
                      <Info label="Завершення">{formatDateTime(event.endsAt)}</Info>
                      <Info label="Локація">
                        {event.location.name}
                        <span className="block text-sm font-normal text-gray-500">
                          {event.location.address}, {event.location.city}
                        </span>
                      </Info>
                      <Info label="Ціна">
                        {Number(event.price) === 0 ? 'Безкоштовно' : formatPrice(event.price)}
                      </Info>
                      <Info label="Організатор">{event.organizer.name}</Info>
                      <Info label="Теги">
                        {event.tags.length === 0 ? (
                          '—'
                        ) : (
                          <span className="flex flex-wrap gap-1.5">
                            {event.tags.map((tag) => (
                              <Badge key={tag.id}>#{tag.name}</Badge>
                            ))}
                          </span>
                        )}
                      </Info>
                    </dl>
                  </section>
                ),
              },
              ...(canManage
                ? [
                    {
                      key: 'participants',
                      label: 'Учасники',
                      content: <ParticipantsTab eventId={event.id} />,
                    },
                  ]
                : []),
            ]}
          />
        </div>

        <aside
          aria-label="Реєстрація"
          className="h-fit rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900"
        >
          <h2 className="mb-3 text-lg font-semibold">Реєстрація</h2>
          {availability.data ? (
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              Вільних місць: <strong>{availability.data.available}</strong> з{' '}
              {availability.data.capacity}
            </p>
          ) : (
            <Skeleton className="mb-4 h-5 w-40" />
          )}

          {myTicket && myTicket.status !== 'CANCELLED' && (
            <div className="space-y-3">
              <p className="text-sm">
                Ви зареєстровані: <TicketStatusBadge status={myTicket.status} />
              </p>
              <Button
                variant="secondary"
                className="w-full"
                isLoading={cancel.isPending}
                onClick={() => cancel.mutate(myTicket.id)}
              >
                Скасувати реєстрацію
              </Button>
            </div>
          )}
          {myTicket?.status === 'CANCELLED' && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Ви скасували реєстрацію на цю подію. Повторна реєстрація недоступна.
            </p>
          )}
          {!myTicket && (
            <Button
              className="w-full"
              isLoading={register.isPending}
              disabled={isPast || soldOut || myTickets.isPending}
              onClick={() => register.mutate({ eventId: event.id })}
            >
              {isPast ? 'Подія завершилась' : soldOut ? 'Місць немає' : 'Зареєструватися'}
            </Button>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Видалити подію?"
        message={`Подію «${event.title}» буде видалено разом з усіма реєстраціями. Цю дію не можна скасувати.`}
        isLoading={remove.isPending}
        onConfirm={() => remove.mutate(event.id, { onSuccess: () => navigate('/events') })}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
