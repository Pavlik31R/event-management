import type { Event, User } from '@/types';

export const isStaff = (user: User | null) => user?.role === 'ADMIN' || user?.role === 'MODERATOR';

/** Подію змінює адміністратор або її організатор (так само перевіряє сервер) */
export const canManageEvent = (user: User | null, event: Pick<Event, 'organizerId'>) =>
  user !== null &&
  (user.role === 'ADMIN' || (user.role === 'MODERATOR' && event.organizerId === user.id));
