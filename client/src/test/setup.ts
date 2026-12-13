import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { useAuthStore } from '@/stores/authStore';

afterEach(() => {
  useAuthStore.setState({ user: null, accessToken: null, refreshToken: null });
  if (typeof document === 'undefined') return; // інтеграційні тести працюють у середовищі node
  cleanup();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

// jsdom не реалізує matchMedia (потрібен useTheme)
if (typeof window !== 'undefined') {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

// jsdom не реалізує ResizeObserver (його використовують Combobox і Popover з Headless UI)
if (typeof window !== 'undefined') {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}
