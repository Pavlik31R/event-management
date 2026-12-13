import NotificationBell from '@/components/notifications/NotificationBell';
import { useSocketStatus } from '@/hooks/useSocketStatus';
import { APP_NAME } from '@/constants';
import { classNames } from '@/utils';

const STATUS = {
  connected: { label: 'Онлайн', dot: 'bg-green-500', hint: 'Оновлення в реальному часі активні' },
  connecting: {
    label: 'Підключення…',
    dot: 'bg-amber-500 animate-pulse',
    hint: 'Відновлення з’єднання із сервером',
  },
  disconnected: {
    label: 'Офлайн',
    dot: 'bg-gray-400',
    hint: 'Немає з’єднання із сервером оновлень',
  },
} as const;

interface TopBarProps {
  onMenuClick: () => void;
  menuOpen: boolean;
}

/** Верхня смуга: кнопка меню (мобільні), стан з'єднання Socket.io та дзвіночок сповіщень */
export default function TopBar({ onMenuClick, menuOpen }: TopBarProps) {
  const status = STATUS[useSocketStatus()];
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-200 bg-white/95 px-4 py-2 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
      <button
        type="button"
        className="rounded-md p-2 hover:bg-gray-100 lg:hidden dark:hover:bg-gray-800"
        aria-label="Відкрити меню"
        aria-expanded={menuOpen}
        aria-controls="sidebar"
        onClick={onMenuClick}
      >
        ☰
      </button>
      <span className="font-bold text-primary-600 lg:hidden dark:text-primary-400">{APP_NAME}</span>

      <div className="ml-auto flex items-center gap-3">
        <span
          role="status"
          title={status.hint}
          className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400"
        >
          <span aria-hidden="true" className={classNames('size-2 rounded-full', status.dot)} />
          {status.label}
        </span>
        <NotificationBell />
      </div>
    </header>
  );
}
