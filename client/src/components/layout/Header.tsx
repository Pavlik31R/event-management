import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import Button from '@/components/common/Button';
import { APP_NAME, NAV_LINKS } from '@/constants';
import { useTheme } from '@/hooks/useTheme';
import { authService } from '@/services/auth';
import { selectUser, useAuthStore } from '@/stores/authStore';
import { classNames } from '@/utils';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  classNames(
    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-primary-50 text-primary-700 dark:bg-gray-800 dark:text-primary-300'
      : 'text-gray-700 hover:text-primary-600 dark:text-gray-300 dark:hover:text-primary-300'
  );

export default function Header() {
  const { theme, toggleTheme } = useTheme();
  const user = useAuthStore(selectUser);
  const [menuOpen, setMenuOpen] = useState(false);

  const authLinks = user ? (
    <>
      <NavLink to="/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>
        Панель
      </NavLink>
      <Button size="sm" variant="secondary" onClick={() => void authService.logout()}>
        Вийти
      </Button>
    </>
  ) : (
    <>
      <NavLink to="/login" className={linkClass} onClick={() => setMenuOpen(false)}>
        Увійти
      </NavLink>
      <Link to="/register" onClick={() => setMenuOpen(false)}>
        <Button size="sm">Реєстрація</Button>
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-900/90">
      <nav className="container mx-auto flex items-center justify-between px-4 py-3">
        <Link to="/" className="text-xl font-bold text-primary-600 dark:text-primary-400">
          {APP_NAME}
        </Link>

        {/* Десктоп: горизонтальне меню */}
        <div className="hidden items-center gap-2 md:flex">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
              {link.label}
            </NavLink>
          ))}
          {authLinks}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Перемкнути тему"
            className="ml-2 rounded-md p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>

        {/* Мобільний: кнопка-«бургер» */}
        <button
          type="button"
          className="rounded-md p-2 hover:bg-gray-100 md:hidden dark:hover:bg-gray-800"
          aria-label="Відкрити меню"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </nav>

      {menuOpen && (
        <div className="flex flex-col items-start gap-2 border-t border-gray-200 px-4 py-3 md:hidden dark:border-gray-800">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={linkClass}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
          {authLinks}
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-md px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            {theme === 'dark' ? '☀️ Світла тема' : '🌙 Темна тема'}
          </button>
        </div>
      )}
    </header>
  );
}
