import { Link } from 'react-router';
import Badge from '@/components/common/Badge';
import type { AppNotification } from '@/types';
import { classNames, formatDateTime } from '@/utils';
import { TYPE_ICONS } from './notify';

interface NotificationItemProps {
  notification: AppNotification;
  onRead: (id: number) => void;
  onDelete: (id: number) => void;
  /** Викликається після переходу за посиланням (наприклад, щоб закрити випадну панель) */
  onNavigate?: () => void;
}

export default function NotificationItem({
  notification: n,
  onRead,
  onDelete,
  onNavigate,
}: NotificationItemProps) {
  const eventId = n.data?.eventId;
  return (
    <div
      className={classNames('flex gap-3 p-3', !n.readAt && 'bg-primary-50 dark:bg-primary-900/20')}
    >
      <span aria-hidden="true" className="text-xl">
        {TYPE_ICONS[n.type]}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{n.title}</p>
          {n.priority === 'HIGH' && <Badge variant="danger">Важливо</Badge>}
          {!n.readAt && (
            <span
              className="size-2 rounded-full bg-primary-600"
              role="img"
              aria-label="Непрочитане"
            />
          )}
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400">{n.body}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-gray-500">
          <time dateTime={n.createdAt}>{formatDateTime(n.createdAt)}</time>
          {eventId && (
            <Link
              to={`/events/${eventId}`}
              className="text-primary-600 hover:underline"
              onClick={() => {
                if (!n.readAt) onRead(n.id);
                onNavigate?.();
              }}
            >
              До події
            </Link>
          )}
          {!n.readAt && (
            <button
              type="button"
              className="text-primary-600 hover:underline"
              onClick={() => onRead(n.id)}
            >
              Позначити прочитаним
            </button>
          )}
          <button
            type="button"
            className="text-red-600 hover:underline"
            aria-label={`Видалити сповіщення: ${n.title}`}
            onClick={() => onDelete(n.id)}
          >
            Видалити
          </button>
        </div>
      </div>
    </div>
  );
}
