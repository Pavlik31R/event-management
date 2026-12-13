export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
// Адреса Socket.io-сервера БЕЗ префікса /api: він належить лише REST-маршрутам (інакше Socket.io сприйме його як namespace)
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3000';
export const APP_NAME = import.meta.env.VITE_APP_NAME ?? 'Events';

export const STORAGE_KEYS = {
  accessToken: 'accessToken',
  theme: 'theme',
} as const;

export const NAV_LINKS = [
  { to: '/', label: 'Головна', end: true },
  { to: '/about', label: 'Про проєкт', end: false },
] as const;

export const CONTACT = {
  email: 'info@example.com',
  phone: '+380 (00) 000-00-00',
  address: 'м. Луцьк, вул. Волі, 1',
} as const;
