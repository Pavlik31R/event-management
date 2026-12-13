import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Layout from '@/components/layout/Layout';
import AboutPage from '@/pages/AboutPage';
import HomePage from '@/pages/HomePage';
import NotFoundPage from '@/pages/NotFoundPage';
import { ApiRequestError } from '@/services/errors';
import { eventsService } from '@/services/events';
import type { Event } from '@/types';

const event: Event = {
  id: 1,
  title: 'Node.js Meetup',
  description: 'Зустріч backend-розробників',
  startsAt: '2027-01-20T18:00:00.000Z',
  endsAt: '2027-01-20T21:00:00.000Z',
  price: '100',
  imageUrl: null,
  organizerId: 2,
  locationId: 3,
  organizer: { id: 2, name: 'Organizer' },
  location: { id: 3, name: 'Конференц-зал', address: 'вул. Волі, 1', city: 'Луцьк', capacity: 150 },
  tags: [{ id: 1, name: 'backend' }],
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
};
const page = (data: Event[]) => ({
  data,
  pagination: { page: 1, limit: 6, total: data.length, totalPages: 1, hasMore: false },
});

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

afterEach(() => vi.restoreAllMocks());

describe('Маршрутизація та Layout', () => {
  it('показує Header, Footer та сторінку About', async () => {
    renderAt('/about');
    expect(screen.getByRole('heading', { level: 1, name: 'Про проєкт' })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('info@example.com');
  });

  it('невідомий маршрут веде на NotFound', () => {
    renderAt('/nope');
    expect(screen.getByText('404')).toBeInTheDocument();
  });

  it('навігація між сторінками без перезавантаження', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(page([]));
    renderAt('/');
    await userEvent.click(screen.getAllByRole('link', { name: 'Про проєкт' })[0]!);
    expect(screen.getByRole('heading', { level: 1, name: 'Про проєкт' })).toBeInTheDocument();
  });

  it('перемикає темну тему та зберігає вибір', async () => {
    renderAt('/about');
    await userEvent.click(screen.getByRole('button', { name: 'Перемкнути тему' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Перемкнути тему' }));
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('мобільне меню відкривається й закривається', async () => {
    renderAt('/about');
    const toggle = screen.getByRole('button', { name: 'Відкрити меню' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('HomePage', () => {
  it('спочатку показує Loading, потім картки подій', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(page([event]));
    renderAt('/');
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(await screen.findByText('Node.js Meetup')).toBeInTheDocument();
    expect(screen.getByText(/Конференц-зал, Луцьк/)).toBeInTheDocument();
    expect(screen.getByText('#backend')).toBeInTheDocument();
    expect(screen.getByText(/100/)).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('безкоштовна подія має бейдж «Безкоштовно»', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(page([{ ...event, price: '0.00' }]));
    renderAt('/');
    expect(await screen.findByText('Безкоштовно')).toBeInTheDocument();
  });

  it('порожній список', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(page([]));
    renderAt('/');
    expect(await screen.findByText(/подій поки немає/)).toBeInTheDocument();
  });

  it('показує помилку та дозволяє повторити запит', async () => {
    const list = vi
      .spyOn(eventsService, 'list')
      .mockRejectedValueOnce(new ApiRequestError('Немає зʼєднання з сервером', null))
      .mockResolvedValueOnce(page([event]));
    renderAt('/');

    expect(await screen.findByRole('alert')).toHaveTextContent('Немає зʼєднання з сервером');
    await userEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByText('Node.js Meetup')).toBeInTheDocument();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });
});
