import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { createQueryClient } from '@/queryClient';
import { useAuthStore } from '@/stores/authStore';
import type { Event, PaginatedResponse, User } from '@/types';

export const makeUser = (over: Partial<User> = {}): User => ({
  id: 1,
  name: 'Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
  avatar: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  ...over,
});

export const makeEvent = (over: Partial<Event> = {}): Event => ({
  id: 1,
  title: 'Node.js Meetup',
  description: 'Зустріч backend-розробників',
  startsAt: '2030-01-20T18:00:00.000Z',
  endsAt: '2030-01-20T21:00:00.000Z',
  price: '100',
  imageUrl: null,
  organizerId: 2,
  locationId: 3,
  organizer: { id: 2, name: 'Organizer' },
  location: { id: 3, name: 'Конференц-зал', address: 'вул. Волі, 1', city: 'Луцьк', capacity: 150 },
  tags: [{ id: 1, name: 'backend' }],
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
  ...over,
});

export const page = <T,>(
  data: T[],
  over: Partial<PaginatedResponse<T>['pagination']> = {}
): PaginatedResponse<T> => ({
  data,
  pagination: { page: 1, limit: 10, total: data.length, totalPages: 1, hasMore: false, ...over },
});

/** Рендерить компонент із QueryClient (без повторів запитів) і MemoryRouter; за потреби задає сесію */
export function renderWithProviders(
  ui: ReactElement,
  {
    route = '/',
    user,
  }: { route?: string | { pathname: string; state?: unknown }; user?: User } = {}
) {
  if (user) useAuthStore.setState({ user, accessToken: 'access', refreshToken: 'refresh' });
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { retry: false, staleTime: 0, refetchOnWindowFocus: false },
  });
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </QueryClientProvider>
    ),
  };
}
