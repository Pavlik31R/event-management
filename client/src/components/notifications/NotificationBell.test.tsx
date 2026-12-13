import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notificationsService } from '@/services/notifications';
import { page, renderWithProviders } from '@/test/utils';
import type { AppNotification } from '@/types';
import NotificationBell from './NotificationBell';

vi.mock('@/services/notifications', () => ({
  notificationsService: {
    list: vi.fn(),
    unreadCount: vi.fn(),
    markRead: vi.fn(),
    readAll: vi.fn(),
    remove: vi.fn(),
  },
}));
const service = vi.mocked(notificationsService);

const makeNotification = (over: Partial<AppNotification> = {}): AppNotification => ({
  id: 1,
  userId: 2,
  type: 'TICKET',
  priority: 'NORMAL',
  title: 'Нова реєстрація',
  body: 'Іван записався на подію',
  data: { eventId: 5 },
  readAt: null,
  createdAt: '2026-11-01T10:00:00.000Z',
  ...over,
});

beforeEach(() => {
  vi.resetAllMocks();
  service.list.mockResolvedValue(
    page([
      makeNotification(),
      makeNotification({
        id: 2,
        title: 'Подію змінено',
        type: 'EVENT_UPDATED',
        data: null,
        readAt: '2026-11-01T11:00:00.000Z',
      }),
    ])
  );
  service.unreadCount.mockResolvedValue(1);
  service.markRead.mockResolvedValue();
  service.readAll.mockResolvedValue();
});

describe('NotificationBell', () => {
  it('на дзвіночку — кількість непрочитаних (в aria-label для скрінрідерів)', async () => {
    renderWithProviders(<NotificationBell />);
    expect(
      await screen.findByRole('button', { name: 'Сповіщення: непрочитаних 1' })
    ).toBeInTheDocument();
  });

  it('панель показує список; «Позначити прочитаним» викликає сервіс з id сповіщення', async () => {
    const user = userEvent.setup();
    renderWithProviders(<NotificationBell />);

    await user.click(await screen.findByRole('button', { name: /Сповіщення: непрочитаних 1/ }));
    expect(await screen.findByText('Нова реєстрація')).toBeInTheDocument();
    expect(screen.getByText('Подію змінено')).toBeInTheDocument();

    // кнопка є лише в непрочитаного сповіщення
    await user.click(screen.getByText('Позначити прочитаним'));
    expect(service.markRead).toHaveBeenCalledWith(1);
  });

  it('«Прочитати всі» викликає масове позначення', async () => {
    const user = userEvent.setup();
    renderWithProviders(<NotificationBell />);

    await user.click(await screen.findByRole('button', { name: /Сповіщення: непрочитаних 1/ }));
    await user.click(await screen.findByText('Прочитати всі'));
    expect(service.readAll).toHaveBeenCalledTimes(1);
  });

  it('без сповіщень: підказка, а «Прочитати всі» вимкнено', async () => {
    service.list.mockResolvedValue(page([]));
    service.unreadCount.mockResolvedValue(0);
    const user = userEvent.setup();
    renderWithProviders(<NotificationBell />);

    await user.click(await screen.findByRole('button', { name: 'Сповіщення: непрочитаних 0' }));
    expect(await screen.findByText('Немає сповіщень')).toBeInTheDocument();
    expect(screen.getByText('Прочитати всі').closest('button')).toBeDisabled();
  });
});
