import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/authStore';
import api from './api';
import { ApiRequestError } from './errors';
import { makeUser } from '@/test/utils';

type Handler = (config: InternalAxiosRequestConfig) => { status: number; data?: unknown };

// Підміняємо адаптер: запит не йде в мережу, а повертає відповідь від handler
function stub(handler: Handler) {
  const calls: InternalAxiosRequestConfig[] = [];
  api.defaults.adapter = (config) => {
    calls.push(config);
    const { status, data = {} } = handler(config);
    const response = { data, status, statusText: '', headers: {}, config };
    return status >= 400
      ? Promise.reject(new AxiosError('fail', String(status), config, null, response))
      : Promise.resolve(response);
  };
  return calls;
}

const session = (over: { accessToken?: string | null; refreshToken?: string | null } = {}) =>
  useAuthStore.setState({ user: makeUser(), accessToken: 'old', refreshToken: 'r1', ...over });

describe('axios interceptors', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('додає токен зі сховища Zustand', async () => {
    session({ accessToken: 'abc' });
    const calls = stub(() => ({ status: 200 }));
    await api.get('/events');
    expect(calls[0]?.headers.Authorization).toBe('Bearer abc');
  });

  it('без сесії заголовок Authorization не додається', async () => {
    const calls = stub(() => ({ status: 200 }));
    await api.get('/events');
    expect(calls[0]?.headers.Authorization).toBeUndefined();
  });

  it('перетворює відповідь сервера на ApiRequestError з повідомленням і details', async () => {
    const details = [{ field: 'title', message: 'Занадто короткий' }];
    stub(() => ({ status: 400, data: { error: 'Помилка валідації', details } }));
    const error = await api.get('/events').catch((e) => e);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({ message: 'Помилка валідації', status: 400, details });
  });

  it('використовує запасне повідомлення, якщо сервер не надіслав error', async () => {
    stub(() => ({ status: 500 }));
    const error = await api.get('/events').catch((e) => e);
    expect(error.message).toMatch(/сервера/);
    expect(error.status).toBe(500);
  });

  it('повідомляє про відсутність з’єднання', async () => {
    api.defaults.adapter = (config) =>
      Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config));
    const error = await api.get('/events').catch((e) => e);
    expect(error.message).toMatch(/з.єднання/);
    expect(error.status).toBeNull();
  });

  it('скасований запит не перетворюється на ApiRequestError', async () => {
    api.defaults.adapter = (config) => Promise.reject(new axios.CanceledError('canceled', config));
    const error = await api.get('/events').catch((e) => e);
    expect(axios.isCancel(error)).toBe(true);
  });

  describe('оновлення сесії при 401', () => {
    // Старий токен відхиляється, новий приймається
    const byToken: Handler = (config) => ({
      status: config.headers.Authorization === 'Bearer new' ? 200 : 401,
    });

    it('без refresh-токена завершує сесію', async () => {
      session({ refreshToken: null });
      stub(() => ({ status: 401, data: { error: 'Недійсний токен' } }));
      const error = await api.get('/events').catch((e) => e);
      expect(error.status).toBe(401);
      expect(useAuthStore.getState().accessToken).toBeNull();
      expect(useAuthStore.getState().user).toBeNull();
    });

    it('оновлює токени й повторює запит з новим токеном', async () => {
      session();
      const post = vi
        .spyOn(axios, 'post')
        .mockResolvedValue({ data: { tokens: { accessToken: 'new', refreshToken: 'r2' } } });
      const calls = stub(byToken);

      const res = await api.get('/events');
      expect(res.status).toBe(200);
      expect(post).toHaveBeenCalledOnce();
      expect(post.mock.calls[0]?.[1]).toEqual({ refreshToken: 'r1' });
      expect(calls).toHaveLength(2); // перший запит і повтор
      expect(calls[1]?.headers.Authorization).toBe('Bearer new');
      expect(useAuthStore.getState()).toMatchObject({ accessToken: 'new', refreshToken: 'r2' });
    });

    it('паралельні 401 ділять один запит на оновлення (інакше ротація токенів скасувала б сесію)', async () => {
      session();
      const post = vi
        .spyOn(axios, 'post')
        .mockImplementation(
          () =>
            new Promise((resolve) =>
              setTimeout(
                () => resolve({ data: { tokens: { accessToken: 'new', refreshToken: 'r2' } } }),
                20
              )
            )
        );
      stub(byToken);

      const results = await Promise.all([
        api.get('/events'),
        api.get('/tickets'),
        api.get('/tags'),
      ]);
      expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
      expect(post).toHaveBeenCalledOnce();
    });

    it('якщо оновити токен не вдалося, завершує сесію', async () => {
      session();
      vi.spyOn(axios, 'post').mockRejectedValue(new Error('refresh відкликано'));
      stub(byToken);
      const error = await api.get('/events').catch((e) => e);
      expect(error).toBeInstanceOf(ApiRequestError);
      expect(error.message).toMatch(/Сесію завершено/);
      expect(useAuthStore.getState().accessToken).toBeNull();
    });

    it('якщо повтор запиту впав з іншою помилкою, сесію не завершує', async () => {
      session();
      vi.spyOn(axios, 'post').mockResolvedValue({
        data: { tokens: { accessToken: 'new', refreshToken: 'r2' } },
      });
      stub((config) =>
        config.headers.Authorization === 'Bearer new'
          ? { status: 403, data: { error: 'Недостатньо прав' } }
          : { status: 401 }
      );
      const error = await api.get('/users').catch((e) => e);
      expect(error.status).toBe(403);
      expect(useAuthStore.getState().accessToken).toBe('new');
    });

    it('401 на запитах /auth/* не запускає оновлення сесії', async () => {
      session();
      const post = vi.spyOn(axios, 'post');
      stub(() => ({ status: 401, data: { error: 'Невірний email або пароль' } }));
      const error = await api.post('/auth/login', {}).catch((e) => e);
      expect(error.message).toBe('Невірний email або пароль');
      expect(post).not.toHaveBeenCalled();
      expect(useAuthStore.getState().accessToken).toBe('old');
    });
  });
});
