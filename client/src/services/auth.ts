import api from './api';
import { useAuthStore } from '@/stores/authStore';
import type { AuthResponse } from '@/types';
import type { LoginFormData } from '@/schemas/auth.schema';

export const authService = {
  async login(credentials: LoginFormData) {
    const { data } = await api.post<AuthResponse>('/auth/login', credentials);
    useAuthStore.getState().login(data.user, data.tokens);
    return data.user;
  },

  async register(payload: { name: string; email: string; password: string }) {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    return data.user;
  },

  /** Відкликає refresh-токен на сервері (помилка мережі не блокує вихід) і завершує локальну сесію */
  async logout() {
    const { refreshToken, logout } = useAuthStore.getState();
    try {
      if (refreshToken) await api.post('/auth/logout', { refreshToken });
    } catch {
      /* сервер недоступний: локальну сесію завершуємо все одно */
    } finally {
      logout();
    }
  },
};
