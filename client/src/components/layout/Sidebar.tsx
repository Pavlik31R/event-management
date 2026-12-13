import { useEffect } from 'react';
import { Link, NavLink } from 'react-router';
import Button from '@/components/common/Button';
import { RoleBadge } from '@/components/common/StatusBadge';
import { APP_NAME } from '@/constants';
import { useTheme } from '@/hooks/useTheme';
import { authService } from '@/services/auth';
import { selectUser, useAuthStore } from '@/stores/authStore';
import { NAV_ITEMS } from '@/constants/navigation';
import { classNames } from '@/utils';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

/** Бічна панель: на екранах ≥ lg завжди видима, на менших висуває як шухляда з затемненням */
export default function Sidebar({ open, onClose }: SidebarProps) {
  const user = useAuthStore(selectUser);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const items = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        id="sidebar"
        aria-label="Бічна панель"
        className={classNames(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-gray-200 bg-white',
          'transition-transform duration-200 dark:border-gray-800 dark:bg-gray-900',
          'lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <Link to="/" className="text-xl font-bold text-primary-600 dark:text-primary-400">
            {APP_NAME}
          </Link>
          <button
            type="button"
            className="rounded-md p-1 hover:bg-gray-100 lg:hidden dark:hover:bg-gray-800"
            aria-label="Закрити меню"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <nav aria-label="Основна навігація" className="flex-1 space-y-1 overflow-y-auto px-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                classNames(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-50 text-primary-700 dark:bg-gray-800 dark:text-primary-300'
                    : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                )
              }
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-3 border-t border-gray-200 p-4 dark:border-gray-800">
          {user && (
            <div className="text-sm">
              <p className="truncate font-medium">{user.name}</p>
              <p className="mb-1 truncate text-gray-500">{user.email}</p>
              <RoleBadge role={user.role} />
            </div>
          )}
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              className="flex-1"
              onClick={() => void authService.logout()}
            >
              Вийти
            </Button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Перемкнути тему"
              className="rounded-md p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
