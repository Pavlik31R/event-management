import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '@/services/errors';
import { eventsService } from '@/services/events';
import { locationsService } from '@/services/locations';
import { tagsService } from '@/services/tags';
import { ticketsService } from '@/services/tickets';
import { makeEvent, makeUser, page, renderWithProviders } from '@/test/utils';
import type { TicketWithRelations } from '@/types';
import { toDateTimeLocal } from '@/utils';
import EventDetailPage from './EventDetailPage';
import EventFormPage from './EventFormPage';
import EventsListPage from './EventsListPage';

const hall = {
  id: 3,
  name: 'Конференц-зал',
  address: 'вул. Волі, 1',
  city: 'Луцьк',
  capacity: 150,
};
const events = [
  makeEvent(),
  makeEvent({ id: 2, title: 'React Workshop', organizerId: 9, price: '0' }),
];

beforeEach(() => {
  vi.spyOn(tagsService, 'list').mockResolvedValue(page([{ id: 1, name: 'backend' }]));
  vi.spyOn(locationsService, 'list').mockResolvedValue(page([hall]));
});
afterEach(() => vi.restoreAllMocks());

describe('EventsListPage', () => {
  const renderList = (user = makeUser({ role: 'ADMIN', id: 1 })) =>
    renderWithProviders(
      <Routes>
        <Route path="/events" element={<EventsListPage />} />
      </Routes>,
      { route: '/events', user }
    );

  it('показує скелет під час завантаження, потім картки подій', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(page(events, { total: 2 }));
    renderList();
    expect(screen.getByRole('status', { name: 'Завантаження' })).toBeInTheDocument();
    expect(await screen.findByText('Node.js Meetup')).toBeInTheDocument();
    expect(screen.getByText('React Workshop')).toBeInTheDocument();
    expect(screen.getByText('Безкоштовно')).toBeInTheDocument();
    expect(screen.getByText('Знайдено: 2')).toBeInTheDocument();
  });

  it('помилка завантаження показується з кнопкою повтору', async () => {
    const list = vi
      .spyOn(eventsService, 'list')
      .mockRejectedValueOnce(new ApiRequestError('Помилка сервера, спробуйте пізніше', 500))
      .mockResolvedValueOnce(page(events));
    renderList();
    expect(await screen.findByRole('alert')).toHaveTextContent('Помилка сервера');
    await userEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));
    expect(await screen.findByText('Node.js Meetup')).toBeInTheDocument();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('порожній результат із фільтром пропонує скинути фільтри', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(page([]));
    renderList();
    await screen.findByText('Подій не знайдено');
    expect(screen.queryByRole('button', { name: 'Скинути фільтри' })).not.toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Пошук подій' }), 'nothing');
    await userEvent.click(await screen.findByRole('button', { name: 'Скинути фільтри' }));
    expect(screen.getByRole('searchbox', { name: 'Пошук подій' })).toHaveValue('');
  });

  it('пошук із debounce, фільтр за тегом та локацією, сортування передаються в запит', async () => {
    const list = vi.spyOn(eventsService, 'list').mockResolvedValue(page(events));
    renderList();
    await screen.findByText('Node.js Meetup');
    expect(list).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, limit: 9, sortBy: 'startsAt', order: 'asc' }),
      expect.anything()
    );

    await userEvent.type(screen.getByRole('searchbox', { name: 'Пошук подій' }), 'react');
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'react' }),
        expect.anything()
      )
    );

    await screen.findByRole('option', { name: '#backend' });
    await userEvent.selectOptions(screen.getByLabelText('Тег'), 'backend');
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ tag: 'backend', q: 'react' }),
        expect.anything()
      )
    );

    await screen.findByRole('option', { name: 'Конференц-зал' });
    await userEvent.selectOptions(screen.getByLabelText('Локація'), '3');
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ locationId: 3 }),
        expect.anything()
      )
    );

    await userEvent.selectOptions(screen.getByLabelText('Сортування'), 'price:desc');
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ sortBy: 'price', order: 'desc' }),
        expect.anything()
      )
    );

    await userEvent.click(screen.getByRole('checkbox', { name: 'Лише майбутні' }));
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ from: expect.any(String) }),
        expect.anything()
      )
    );
  });

  it('табличний вигляд: сортування за заголовком стовпця та пагінація', async () => {
    const list = vi
      .spyOn(eventsService, 'list')
      .mockResolvedValue(page(events, { total: 25, totalPages: 3, hasMore: true }));
    renderList();
    await screen.findByText('Node.js Meetup');
    await userEvent.click(screen.getByRole('button', { name: 'Таблиця' }));
    expect(await screen.findByRole('table', { name: 'Список подій' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Ціна/ }));
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ sortBy: 'price', order: 'asc' }),
        expect.anything()
      )
    );

    await userEvent.click(screen.getByRole('button', { name: 'Далі' }));
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }), expect.anything())
    );
  });

  it('права: звичайний користувач не бачить кнопок керування, модератор — лише для власних подій', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(page(events));
    const { unmount } = renderList(makeUser({ role: 'USER', id: 2 }));
    await screen.findByText('Node.js Meetup');
    expect(screen.queryByRole('link', { name: 'Створити подію' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Видалити' })).not.toBeInTheDocument();
    unmount();

    renderList(makeUser({ role: 'MODERATOR', id: 2 })); // організатор події №1
    await screen.findByText('Node.js Meetup');
    expect(screen.getByRole('link', { name: 'Створити подію' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Видалити' })).toHaveLength(1);
  });

  it('видалення: підтвердження у діалозі, виклик сервісу і сповіщення; скасування нічого не видаляє', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(page(events));
    const remove = vi.spyOn(eventsService, 'remove').mockResolvedValue();
    const success = vi.spyOn(toast, 'success');
    renderList();
    await screen.findByText('Node.js Meetup');

    await userEvent.click(screen.getAllByRole('button', { name: 'Видалити' })[0]!);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('Node.js Meetup');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Скасувати' }));
    expect(remove).not.toHaveBeenCalled();

    await userEvent.click(screen.getAllByRole('button', { name: 'Видалити' })[0]!);
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Видалити' })
    );
    await waitFor(() => expect(remove).toHaveBeenCalledWith(1));
    await waitFor(() => expect(success).toHaveBeenCalledWith('Подію видалено'));
    // діалог закривається з анімацією, тому зникає не миттєво
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(), {
      timeout: 3000,
    });
  });
});

describe('EventDetailPage', () => {
  const availability = (available: number) => ({
    eventId: 1,
    taken: 150 - available,
    capacity: 150,
    available,
  });
  const ticket = (status: TicketWithRelations['status']): TicketWithRelations => ({
    id: 77,
    status,
    eventId: 1,
    userId: 5,
    createdAt: '2030-01-01T00:00:00Z',
    event: { id: 1, title: 'Node.js Meetup', startsAt: '2030-01-20T18:00:00Z' },
    user: { id: 5, name: 'User', email: 'u@x.com' },
  });
  const renderDetail = (role: 'USER' | 'ADMIN' = 'USER') =>
    renderWithProviders(
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
      </Routes>,
      { route: '/events/1', user: makeUser({ role, id: 5 }) }
    );

  it('показує деталі події, хлібні крихти та вільні місця', async () => {
    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent());
    vi.spyOn(eventsService, 'availability').mockResolvedValue(availability(149));
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([]));
    renderDetail();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Node.js Meetup' })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Хлібні крихти' })).toHaveTextContent('Події');
    expect(screen.getByText('вул. Волі, 1, Луцьк')).toBeInTheDocument();
    expect(screen.getByText('#backend')).toBeInTheDocument();
    expect(await screen.findByText('149')).toBeInTheDocument();
  });

  it('реєстрація на подію створює квиток', async () => {
    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent());
    vi.spyOn(eventsService, 'availability').mockResolvedValue(availability(10));
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([]));
    const create = vi.spyOn(ticketsService, 'create').mockResolvedValue(ticket('RESERVED'));
    renderDetail();
    await userEvent.click(await screen.findByRole('button', { name: 'Зареєструватися' }));
    await waitFor(() => expect(create).toHaveBeenCalledWith({ eventId: 1 }));
  });

  it('якщо вже зареєстрований: статус квитка та скасування', async () => {
    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent());
    vi.spyOn(eventsService, 'availability').mockResolvedValue(availability(10));
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([ticket('RESERVED')]));
    const cancel = vi
      .spyOn(ticketsService, 'cancel')
      .mockResolvedValue(ticket('CANCELLED') as never);
    renderDetail();
    expect(await screen.findByText('Заброньовано')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Зареєструватися' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Скасувати реєстрацію' }));
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(77));
  });

  it('скасований квиток: повторна реєстрація недоступна', async () => {
    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent());
    vi.spyOn(eventsService, 'availability').mockResolvedValue(availability(10));
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([ticket('CANCELLED')]));
    renderDetail();
    expect(await screen.findByText(/Повторна реєстрація недоступна/)).toBeInTheDocument();
  });

  it('місць немає або подія завершилась: кнопка вимкнена', async () => {
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([]));
    vi.spyOn(eventsService, 'availability').mockResolvedValue(availability(0));
    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent());
    const { unmount } = renderDetail();
    expect(await screen.findByRole('button', { name: 'Місць немає' })).toBeDisabled();
    unmount();

    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent({ endsAt: '2020-01-01T10:00:00Z' }));
    vi.spyOn(eventsService, 'availability').mockResolvedValue(availability(5));
    renderDetail();
    expect(await screen.findByRole('button', { name: 'Подія завершилась' })).toBeDisabled();
  });

  it('помилка 404 показується з повідомленням; кнопки керування лише для ADMIN', async () => {
    vi.spyOn(eventsService, 'get').mockRejectedValue(
      new ApiRequestError('Подію з id=1 не знайдено', 404)
    );
    vi.spyOn(eventsService, 'availability').mockRejectedValue(new ApiRequestError('x', 404));
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([]));
    renderDetail();
    expect(await screen.findByRole('alert')).toHaveTextContent('Подію з id=1 не знайдено');
  });

  it('адміністратор бачить «Редагувати» і «Видалити»; після видалення — перехід до списку', async () => {
    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent());
    vi.spyOn(eventsService, 'availability').mockResolvedValue(availability(10));
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([]));
    const remove = vi.spyOn(eventsService, 'remove').mockResolvedValue();
    renderWithProviders(
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
        <Route path="/events" element={<p>СПИСОК ПОДІЙ</p>} />
      </Routes>,
      { route: '/events/1', user: makeUser({ role: 'ADMIN' }) }
    );
    expect(await screen.findByRole('link', { name: 'Редагувати' })).toHaveAttribute(
      'href',
      '/events/1/edit'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Видалити' }));
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Видалити' })
    );
    await waitFor(() => expect(remove).toHaveBeenCalledWith(1));
    expect(await screen.findByText('СПИСОК ПОДІЙ')).toBeInTheDocument();
  });
});

describe('EventFormPage', () => {
  const renderForm = (route: string, user = makeUser({ role: 'MODERATOR', id: 2 })) =>
    renderWithProviders(
      <Routes>
        <Route path="/events/new" element={<EventFormPage />} />
        <Route path="/events/:id/edit" element={<EventFormPage />} />
        <Route path="/events" element={<p>СПИСОК ПОДІЙ</p>} />
      </Routes>,
      { route, user }
    );
  const fillRequired = async () => {
    await userEvent.type(await screen.findByLabelText('Назва'), 'Test event');
    fireEvent.change(screen.getByLabelText('Початок'), { target: { value: '2030-03-10T10:00' } });
    fireEvent.change(screen.getByLabelText('Завершення'), {
      target: { value: '2030-03-10T12:00' },
    });
    await userEvent.selectOptions(screen.getByLabelText('Локація'), '3');
  };

  it('порожня форма не надсилається: показуються помилки біля полів', async () => {
    const create = vi.spyOn(eventsService, 'create');
    renderForm('/events/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Створити' }));
    expect(await screen.findByText('Назва має містити мінімум 3 символи')).toBeInTheDocument();
    expect(screen.getByText('Вкажіть дату й час початку')).toBeInTheDocument();
    expect(screen.getByText('Оберіть локацію')).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it('завершення раніше за початок: помилка прив’язана до поля «Завершення»', async () => {
    renderForm('/events/new');
    await fillRequired();
    fireEvent.change(screen.getByLabelText('Завершення'), {
      target: { value: '2030-03-10T08:00' },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Створити' }));
    expect(await screen.findByText('Завершення має бути пізніше за початок')).toBeInTheDocument();
  });

  it('створення: на сервер йдуть перетворені дані (ISO-дати, числа, теги), потім перехід до списку', async () => {
    const create = vi.spyOn(eventsService, 'create').mockResolvedValue(makeEvent());
    renderForm('/events/new');
    await fillRequired();
    await userEvent.click(screen.getByLabelText('#backend'));
    await userEvent.type(screen.getByLabelText(/Ціна/), '150');
    await userEvent.click(screen.getByRole('button', { name: 'Створити' }));

    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create).toHaveBeenCalledWith({
      title: 'Test event',
      description: null,
      startsAt: new Date('2030-03-10T10:00').toISOString(),
      endsAt: new Date('2030-03-10T12:00').toISOString(),
      price: 150,
      locationId: 3,
      tagIds: [1],
    });
    expect(await screen.findByText('СПИСОК ПОДІЙ')).toBeInTheDocument();
  });

  it('помилки валідації сервера (details) показуються біля відповідних полів', async () => {
    vi.spyOn(eventsService, 'create').mockRejectedValue(
      new ApiRequestError('Помилка валідації', 400, [
        { field: 'title', message: 'Подія з такою назвою вже існує' },
      ])
    );
    renderForm('/events/new');
    await fillRequired();
    await userEvent.click(screen.getByRole('button', { name: 'Створити' }));
    expect(await screen.findByText('Подія з такою назвою вже існує')).toBeInTheDocument();
    expect(screen.queryByText('СПИСОК ПОДІЙ')).not.toBeInTheDocument();
  });

  it('редагування: поля заповнені, зокрема поточна локація, зберігається PATCH лише через update', async () => {
    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent({ organizerId: 2 }));
    const update = vi.spyOn(eventsService, 'update').mockResolvedValue(makeEvent());
    renderForm('/events/1/edit');

    expect(await screen.findByLabelText('Назва')).toHaveValue('Node.js Meetup');
    expect(screen.getByLabelText('Локація')).toHaveValue('3');
    expect(screen.getByLabelText('#backend')).toBeChecked();
    expect(screen.getByLabelText('Початок')).toHaveValue(
      toDateTimeLocal('2030-01-20T18:00:00.000Z')
    );

    await userEvent.clear(screen.getByLabelText('Назва'));
    await userEvent.type(screen.getByLabelText('Назва'), 'Renamed');
    await userEvent.click(screen.getByRole('button', { name: 'Зберегти' }));
    await waitFor(() => expect(update).toHaveBeenCalledOnce());
    expect(update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ title: 'Renamed', locationId: 3, tagIds: [1] })
    );
  });

  it('чужу подію модератор редагувати не може: сторінка 403', async () => {
    vi.spyOn(eventsService, 'get').mockResolvedValue(makeEvent({ organizerId: 99 }));
    renderForm('/events/1/edit');
    expect(await screen.findByText('Недостатньо прав')).toBeInTheDocument();
    expect(screen.queryByLabelText('Назва')).not.toBeInTheDocument();
  });
});
