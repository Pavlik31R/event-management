import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { Link } from 'react-router';
import {
  useDeleteNotification,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from '@/queries/notifications';
import NotificationItem from './NotificationItem';

/**
 * Дзвіночок зі списком останніх сповіщень. Лише відображає дані (запити TanStack Query); підписка на події
 * сервера та спливаючі повідомлення — у useNotificationsRealtime (викликається один раз у DashboardLayout).
 */
export default function NotificationBell() {
  const unread = useUnreadCount().data ?? 0;
  const { data, isPending, isError } = useNotifications({ limit: 8 });
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const remove = useDeleteNotification();

  return (
    <Popover className="relative">
      <PopoverButton
        aria-label={`Сповіщення: непрочитаних ${unread}`}
        className="relative rounded-full p-2 hover:bg-gray-100 data-open:bg-gray-100 dark:hover:bg-gray-800 dark:data-open:bg-gray-800"
      >
        <span aria-hidden="true">🔔</span>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white"
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </PopoverButton>

      <PopoverPanel
        anchor="bottom start"
        className="z-50 w-[min(22rem,calc(100vw-2rem))] rounded-lg border border-gray-200 bg-white shadow-lg [--anchor-gap:8px] dark:border-gray-700 dark:bg-gray-900"
      >
        {({ close }) => (
          <>
            <div className="flex items-center justify-between border-b border-gray-200 p-3 dark:border-gray-700">
              <h2 className="font-semibold">Сповіщення</h2>
              <button
                type="button"
                disabled={unread === 0 || markAll.isPending}
                onClick={() => markAll.mutate()}
                className="text-sm text-primary-600 hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
              >
                Прочитати всі
              </button>
            </div>

            <div className="max-h-96 divide-y divide-gray-200 overflow-y-auto dark:divide-gray-700">
              {isPending && <p className="p-4 text-center text-gray-500">Завантаження…</p>}
              {isError && (
                <p className="p-4 text-center text-red-600">Не вдалося завантажити сповіщення</p>
              )}
              {data?.data.length === 0 && (
                <p className="p-4 text-center text-gray-500">Немає сповіщень</p>
              )}
              {data?.data.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onRead={(id) => markRead.mutate(id)}
                  onDelete={(id) => remove.mutate(id)}
                  onNavigate={close}
                />
              ))}
            </div>

            <Link
              to="/notifications"
              onClick={() => close()}
              className="block border-t border-gray-200 p-3 text-center text-sm text-primary-600 hover:underline dark:border-gray-700"
            >
              Усі сповіщення
            </Link>
          </>
        )}
      </PopoverPanel>
    </Popover>
  );
}
