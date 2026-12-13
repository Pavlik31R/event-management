import { describe, expect, it } from 'vitest';
import { makeUser } from '@/test/utils';
import { selectIsAuthenticated, useAuthStore } from './authStore';

describe('authStore', () => {
  it('login зберігає користувача й токени, logout очищає', () => {
    const user = makeUser();
    useAuthStore.getState().login(user, { accessToken: 'a', refreshToken: 'r' });
    expect(useAuthStore.getState()).toMatchObject({ user, accessToken: 'a', refreshToken: 'r' });
    expect(selectIsAuthenticated(useAuthStore.getState())).toBe(true);

    useAuthStore.getState().logout();
    expect(useAuthStore.getState()).toMatchObject({
      user: null,
      accessToken: null,
      refreshToken: null,
    });
    expect(selectIsAuthenticated(useAuthStore.getState())).toBe(false);
  });

  it('setTokens оновлює токени, не чіпаючи користувача', () => {
    const user = makeUser();
    useAuthStore.getState().login(user, { accessToken: 'a', refreshToken: 'r' });
    useAuthStore.getState().setTokens({ accessToken: 'a2', refreshToken: 'r2' });
    expect(useAuthStore.getState()).toMatchObject({ user, accessToken: 'a2', refreshToken: 'r2' });
  });

  it('persist зберігає сесію в localStorage під ключем auth-storage', () => {
    useAuthStore.getState().login(makeUser(), { accessToken: 'saved', refreshToken: 'r' });
    const stored = JSON.parse(localStorage.getItem('auth-storage') ?? '{}');
    expect(stored.state.accessToken).toBe('saved');
  });
});
