import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ProtectedRoute, { GuestRoute } from '@/components/ProtectedRoute';
import { authService } from '@/services/auth';
import { makeUser, renderWithProviders } from '@/test/utils';
import DashboardLayout from './DashboardLayout';

afterEach(() => vi.restoreAllMocks());

const routes = (
  <Routes>
    <Route
      path="/login"
      element={
        <GuestRoute>
          <p>СТОРІНКА ВХОДУ</p>
        </GuestRoute>
      }
    />
    <Route path="/dashboard" element={<p>ПАНЕЛЬ</p>} />
    <Route element={<ProtectedRoute />}>
      <Route path="/private" element={<p>ПРИВАТНА СТОРІНКА</p>} />
    </Route>
    <Route element={<ProtectedRoute roles={['ADMIN']} />}>
      <Route path="/admin" element={<p>СТОРІНКА АДМІНА</p>} />
    </Route>
  </Routes>
);

describe('ProtectedRoute', () => {
  it('гостя перенаправляє на /login', () => {
    renderWithProviders(routes, { route: '/private' });
    expect(screen.getByText('СТОРІНКА ВХОДУ')).toBeInTheDocument();
    expect(screen.queryByText('ПРИВАТНА СТОРІНКА')).not.toBeInTheDocument();
  });

  it('автентифікований користувач бачить захищену сторінку', () => {
    renderWithProviders(routes, { route: '/private', user: makeUser({ role: 'USER' }) });
    expect(screen.getByText('ПРИВАТНА СТОРІНКА')).toBeInTheDocument();
  });

  it('користувач без потрібної ролі бачить 403, а не перенаправлення', () => {
    renderWithProviders(routes, { route: '/admin', user: makeUser({ role: 'MODERATOR' }) });
    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.queryByText('СТОРІНКА АДМІНА')).not.toBeInTheDocument();
  });

  it('адміністратор має доступ до сторінки для ADMIN', () => {
    renderWithProviders(routes, { route: '/admin', user: makeUser({ role: 'ADMIN' }) });
    expect(screen.getByText('СТОРІНКА АДМІНА')).toBeInTheDocument();
  });

  it('GuestRoute: увійшовшого користувача перенаправляє з /login на /dashboard', () => {
    renderWithProviders(routes, { route: '/login', user: makeUser() });
    expect(screen.getByText('ПАНЕЛЬ')).toBeInTheDocument();
    expect(screen.queryByText('СТОРІНКА ВХОДУ')).not.toBeInTheDocument();
  });
});

describe('Sidebar у DashboardLayout', () => {
  const layout = (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<p>ВМІСТ</p>} />
      </Route>
    </Routes>
  );
  const links = () =>
    screen.getAllByRole('link').map((l) => l.textContent?.replace(/[^\p{L}\s]/gu, '').trim());

  it('USER бачить лише загальні розділи', () => {
    renderWithProviders(layout, { route: '/dashboard', user: makeUser({ role: 'USER' }) });
    expect(links()).toEqual(expect.arrayContaining(['Панель', 'Події', 'Квитки']));
    expect(links()).not.toContain('Локації');
    expect(links()).not.toContain('Користувачі');
  });

  it('MODERATOR додатково бачить локації й теги, але не користувачів', () => {
    renderWithProviders(layout, { route: '/dashboard', user: makeUser({ role: 'MODERATOR' }) });
    expect(links()).toEqual(expect.arrayContaining(['Локації', 'Теги']));
    expect(links()).not.toContain('Користувачі');
  });

  it('ADMIN бачить усі розділи', () => {
    renderWithProviders(layout, { route: '/dashboard', user: makeUser({ role: 'ADMIN' }) });
    expect(links()).toEqual(expect.arrayContaining(['Локації', 'Теги', 'Користувачі']));
  });

  it('на мобільних бічна панель відкривається кнопкою і закривається Escape та кліком по посиланню', async () => {
    renderWithProviders(layout, { route: '/dashboard', user: makeUser() });
    const sidebar = screen.getByRole('complementary', { name: 'Бічна панель' });
    expect(sidebar).toHaveClass('-translate-x-full');

    await userEvent.click(screen.getByRole('button', { name: 'Відкрити меню' }));
    expect(sidebar).toHaveClass('translate-x-0');
    expect(screen.getByRole('button', { name: 'Відкрити меню' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );

    await userEvent.keyboard('{Escape}');
    expect(sidebar).toHaveClass('-translate-x-full');

    await userEvent.click(screen.getByRole('button', { name: 'Відкрити меню' }));
    await userEvent.click(screen.getByRole('link', { name: /Події/ }));
    expect(sidebar).toHaveClass('-translate-x-full');
  });

  it('кнопка «Вийти» викликає authService.logout', async () => {
    const logout = vi.spyOn(authService, 'logout').mockResolvedValue();
    renderWithProviders(layout, { route: '/dashboard', user: makeUser() });
    await userEvent.click(screen.getByRole('button', { name: 'Вийти' }));
    expect(logout).toHaveBeenCalledOnce();
  });
});
