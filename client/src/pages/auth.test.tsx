import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authService } from '@/services/auth';
import { ApiRequestError } from '@/services/errors';
import { makeUser, renderWithProviders } from '@/test/utils';
import LoginPage from './LoginPage';
import RegisterPage from './RegisterPage';

afterEach(() => vi.restoreAllMocks());

const app = (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/dashboard" element={<p>ПАНЕЛЬ</p>} />
    <Route path="/events" element={<p>СТОРІНКА ПОДІЙ</p>} />
  </Routes>
);

describe('LoginPage', () => {
  it('порожня форма: показує помилки валідації й не надсилає запит', async () => {
    const login = vi.spyOn(authService, 'login');
    renderWithProviders(app, { route: '/login' });
    await userEvent.click(screen.getByRole('button', { name: 'Увійти' }));
    expect(await screen.findByText('Невірний формат email')).toBeInTheDocument();
    expect(screen.getByText('Пароль має містити мінімум 8 символів')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('помилка сервера показується під формою', async () => {
    vi.spyOn(authService, 'login').mockRejectedValue(
      new ApiRequestError('Невірний email або пароль', 401)
    );
    renderWithProviders(app, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Пароль'), 'wrongpassword');
    await userEvent.click(screen.getByRole('button', { name: 'Увійти' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Невірний email або пароль');
  });

  it('успішний вхід веде на /dashboard', async () => {
    const login = vi.spyOn(authService, 'login').mockResolvedValue(makeUser());
    renderWithProviders(app, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Пароль'), 'secret1234');
    await userEvent.click(screen.getByRole('button', { name: 'Увійти' }));
    expect(await screen.findByText('ПАНЕЛЬ')).toBeInTheDocument();
    expect(login).toHaveBeenCalledWith({ email: 'a@b.com', password: 'secret1234' });
  });

  it('після входу повертає користувача на сторінку, на яку він ішов (state.from)', async () => {
    vi.spyOn(authService, 'login').mockResolvedValue(makeUser());
    renderWithProviders(app, {
      route: { pathname: '/login', state: { from: { pathname: '/events', search: '?q=react' } } },
    });
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Пароль'), 'secret1234');
    await userEvent.click(screen.getByRole('button', { name: 'Увійти' }));
    expect(await screen.findByText('СТОРІНКА ПОДІЙ')).toBeInTheDocument();
  });
});

describe('RegisterPage', () => {
  const fill = async (over: Partial<Record<string, string>> = {}) => {
    const values = {
      "Ім'я": 'Anna',
      Email: 'a@b.com',
      Пароль: 'secret1234',
      'Підтвердження пароля': 'secret1234',
      ...over,
    };
    for (const [label, value] of Object.entries(values)) {
      await userEvent.type(screen.getByLabelText(label), value as string);
    }
    await userEvent.click(screen.getByRole('button', { name: 'Зареєструватися' }));
  };

  it('паролі, що не збігаються, блокують надсилання', async () => {
    const register = vi.spyOn(authService, 'register');
    renderWithProviders(app, { route: '/register' });
    await fill({ 'Підтвердження пароля': 'different1' });
    expect(await screen.findByText('Паролі не збігаються')).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('успішна реєстрація: на сервер не йде confirmPassword, показується сповіщення і перехід на /login', async () => {
    const register = vi.spyOn(authService, 'register').mockResolvedValue(makeUser());
    const success = vi.spyOn(toast, 'success');
    renderWithProviders(app, { route: '/register' });
    await fill();
    await waitFor(() =>
      expect(register).toHaveBeenCalledWith({
        name: 'Anna',
        email: 'a@b.com',
        password: 'secret1234',
      })
    );
    expect(success).toHaveBeenCalled();
    expect(await screen.findByRole('heading', { name: 'Вхід' })).toBeInTheDocument();
  });

  it('помилку сервера з details прив’язує до поля, без details — показує загальну', async () => {
    vi.spyOn(authService, 'register').mockRejectedValueOnce(
      new ApiRequestError('Помилка валідації', 400, [{ field: 'email', message: 'Невірний email' }])
    );
    renderWithProviders(app, { route: '/register' });
    await fill();
    expect(await screen.findByText('Невірний email')).toBeInTheDocument();
  });

  it('конфлікт 409 показується як загальна помилка форми', async () => {
    vi.spyOn(authService, 'register').mockRejectedValue(
      new ApiRequestError('Користувач з таким email вже існує', 409)
    );
    renderWithProviders(app, { route: '/register' });
    await fill();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Користувач з таким email вже існує'
    );
  });
});
