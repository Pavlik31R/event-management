import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthTokens, User } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  login: (user: User, tokens: AuthTokens) => void;
  setTokens: (tokens: AuthTokens) => void;
  logout: () => void;
}

/**
 * Єдине джерело правди про сесію. Middleware persist сам зберігає стан у localStorage
 * (ключ auth-storage) і відновлює його після перезавантаження сторінки.
 *
 * Увага: localStorage доступний будь-якому JavaScript на сторінці, тому XSS-вразливість
 * дозволить викрасти токени. Це свідомий компроміс навчального проєкту; у промислових системах
 * refresh-токен тримають в httpOnly-кукі, а access-токен лише в пам'яті.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      login: (user, tokens) =>
        set({ user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }),
      setTokens: (tokens) =>
        set({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }),
      logout: () => set({ user: null, accessToken: null, refreshToken: null }),
    }),
    { name: 'auth-storage' }
  )
);

// Селектори: компонент перемальовується лише тоді, коли змінилася потрібна йому частина стану
export const selectIsAuthenticated = (state: AuthState) => state.accessToken !== null;
export const selectUser = (state: AuthState) => state.user;
