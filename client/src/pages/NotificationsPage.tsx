import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorMessage from '@/components/common/ErrorMessage';
import PageHeader from '@/components/common/PageHeader';
import { TableSkeleton } from '@/components/common/Skeleton';
import NotificationItem from '@/components/notifications/NotificationItem';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { useUrlState } from '@/hooks/useUrlState';
import {
  useDeleteNotification,
  useInfiniteNotifications,
  useMarkAllRead,
  useMarkRead,
} from '@/queries/notifications';

const DEFAULTS = { unread: '' };

/** Історія сповіщень із нескінченним прокручуванням: наступна сторінка підвантажується, коли користувач дістався кінця */
export default function NotificationsPage() {
  const { state, update } = useUrlState(DEFAULTS);
  const query = useInfiniteNotifications(state.unread === '1');
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const remove = useDeleteNotification();

  const items = query.data?.pages.flatMap((page) => page.data) ?? [];
  const total = query.data?.pages[0]?.pagination.total ?? 0;
  const sentinel = useInfiniteScroll({
    hasNextPage: query.hasNextPage,
    isFetching: query.isFetching,
    fetchNextPage: query.fetchNextPage,
  });

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Сповіщення"
        breadcrumbs={[{ label: 'Панель', to: '/dashboard' }, { label: 'Сповіщення' }]}
        actions={
          <Button
            variant="secondary"
            isLoading={markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            Прочитати всі
          </Button>
        }
      />

      <label className="mb-4 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={state.unread === '1'}
          onChange={(e) => update({ unread: e.target.checked ? '1' : '' })}
        />
        Лише непрочитані
      </label>

      {query.isPending && <TableSkeleton />}
      {query.isError && (
        <ErrorMessage message={query.error.message} onRetry={() => void query.refetch()} />
      )}
      {query.data && items.length === 0 && <EmptyState title="Сповіщень немає" />}

      {items.length > 0 && (
        <>
          <div
            role="feed"
            aria-busy={query.isFetchingNextPage}
            className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900"
          >
            {items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onRead={(id) => markRead.mutate(id)}
                onDelete={(id) => remove.mutate(id)}
              />
            ))}
          </div>

          {/* «Сторож»: коли він з'являється у видимій області, завантажується наступна сторінка */}
          <div ref={sentinel} aria-hidden="true" className="h-1" />
          <div className="mt-4 text-center text-sm text-gray-500">
            {query.hasNextPage ? (
              <Button
                variant="secondary"
                isLoading={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                Завантажити ще
              </Button>
            ) : (
              `Це всі сповіщення (${total})`
            )}
          </div>
        </>
      )}
    </div>
  );
}
