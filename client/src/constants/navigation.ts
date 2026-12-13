import type { Role } from '@/types';

export interface NavItem {
  to: string;
  label: string;
  icon: string;
  roles?: Role[];
}

const STAFF: Role[] = ['MODERATOR', 'ADMIN'];

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Панель', icon: '🏠' },
  { to: '/events', label: 'Події', icon: '📅' },
  { to: '/calendar', label: 'Календар', icon: '🗓️' },
  { to: '/tickets', label: 'Квитки', icon: '🎫' },
  { to: '/notifications', label: 'Сповіщення', icon: '🔔' },
  { to: '/locations', label: 'Локації', icon: '📍', roles: STAFF },
  { to: '/tags', label: 'Теги', icon: '🏷️', roles: STAFF },
  { to: '/users', label: 'Користувачі', icon: '👥', roles: ['ADMIN'] },
];
