import axios, { type InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '@/constants';
import { useAuthStore } from '@/stores/authStore';
import type { ApiError, AuthTokens } from '@/types';
import { ApiRequestError, statusMessage } from './errors';

const TIMEOUT = 10_000;

const api = axios.create({
  baseURL: API_URL,
  timeout: TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor запиту: додає токен доступу зі сховища Zustand
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Оновлення пари токенів. Сервер ротує refresh-токен (старий відкликається, а повторне його використання
 * скасовує всі сесії), тому паралельні 401 мають ділити один запит на оновлення.
 */
let refreshing: Promise<void> | null = null;

function refreshTokens(): Promise<void> {
  refreshing ??= (async () => {
    const { refreshToken, setTokens } = useAuthStore.getState();
    if (!refreshToken) throw new Error('Немає refresh-токена');
    // Окремий виклик axios без interceptors, щоб не зациклитися
    const { data } = await axios.post<{ tokens: AuthTokens }>(
      `${API_URL}/auth/refresh`,
      { refreshToken },
      { timeout: TIMEOUT }
    );
    setTokens(data.tokens);
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Оновлює пару токенів (одночасні виклики діляться одним запитом) */
export const refreshSession = refreshTokens;

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Interceptor відповіді: оновлення токена при 401 і централізоване перетворення помилок
api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    // Скасований запит (AbortController) — не помилка, передаємо як є
    if (axios.isCancel(error) || !axios.isAxiosError<ApiError>(error)) {
      return Promise.reject(error);
    }

    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status ?? null;
    // Запити /auth/*: там 401 означає «невірні дані», а не «прострочений токен»
    const isAuthRequest = original?.url?.startsWith('/auth/') ?? false;

    if (status === 401 && original && !isAuthRequest) {
      const { refreshToken, logout } = useAuthStore.getState();
      if (refreshToken && !original._retry) {
        original._retry = true;
        try {
          await refreshTokens();
          return await api(original); // повторюємо запит з новим токеном (його додасть interceptor запиту)
        } catch (retryError) {
          // Якщо повторний запит упав не через сесію, віддаємо його помилку як є
          if (retryError instanceof ApiRequestError && retryError.status !== 401) {
            return Promise.reject(retryError);
          }
        }
      }
      // Оновити сесію не вдалося: завершуємо її, ProtectedRoute перенаправить на /login
      logout();
      return Promise.reject(new ApiRequestError('Сесію завершено. Увійдіть знову', 401));
    }

    const message = !error.response
      ? 'Немає з\u2019єднання з сервером'
      : (error.response.data?.error ?? statusMessage(error.response.status));

    return Promise.reject(new ApiRequestError(message, status, error.response?.data?.details));
  }
);

export default api;
