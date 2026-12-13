import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '@/services/errors';
import { eventsService } from '@/services/events';
import { locationsService } from '@/services/locations';
import { statsService } from '@/services/stats';
import { tagsService } from '@/services/tags';
import { ticketsService } from '@/services/tickets';
import { usersService } from '@/services/users';
import { makeUser, page, renderWithProviders } from '@/test/utils';
import type { Location, Tag, TicketWithRelations } from '@/types';
import DashboardPage from './DashboardPage';
import LocationFormPage from './locations/LocationFormPage';
import LocationsListPage from './locations/LocationsListPage';
import TagFormPage from './tags/TagFormPage';
import TagsListPage from './tags/TagsListPage';
import TicketsListPage from './tickets/TicketsListPage';
import UserFormPage from './users/UserFormPage';
import UsersListPage from './users/UsersListPage';

afterEach(() => vi.restoreAllMocks());

const hall: Location = {
  id: 3,
  name: 'Конференц-зал',
  address: 'вул. Волі, 1',
  city: 'Луцьк',
  capacity: 150,
};

describe('Локації', () => {
  const renderList = (role: 'ADMIN' | 'MODERATOR') =>
    renderWithProviders(
      <Routes>
        <Route path="/locations" element={<LocationsListPage />} />
      </Routes>,
      { route: '/locations', user: makeUser({ role }) }
    );

  it('таблиця з сортуванням за заголовком; видалення доступне лише ADMIN', async () => {
    const list = vi.spyOn(locationsService, 'list').mockResolvedValue(page([hall]));
    const { unmount } = renderList('ADMIN');
    expect(await screen.findByText('Конференц-зал')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Видалити' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Місткість/ }));
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ sortBy: 'capacity', order: 'asc' }),
        expect.anything()
      )
    );
    unmount();

    renderList('MODERATOR');
    await screen.findByText('Конференц-зал');
    expect(screen.queryByRole('button', { name: 'Видалити' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Редагувати' })).toHaveAttribute(
      'href',
      '/locations/3/edit'
    );
  });

  it('помилка 409 при видаленні локації з подіями показує повідомлення сервера', async () => {
    vi.spyOn(locationsService, 'list').mockResolvedValue(page([hall]));
    vi.spyOn(locationsService, 'remove').mockRejectedValue(
      new ApiRequestError("Порушено зв'язок з іншою сутністю", 409)
    );
    const { default: toast } = await import('react-hot-toast');
    const error = vi.spyOn(toast, 'error');
    renderList('ADMIN');
    await userEvent.click(await screen.findByRole('button', { name: 'Видалити' }));
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Видалити' })
    );
    await waitFor(() => expect(error).toHaveBeenCalledWith("Порушено зв'язок з іншою сутністю"));
  });

  it('форма створення: місткість приводиться до числа, помилки валідації біля полів', async () => {
    const create = vi.spyOn(locationsService, 'create').mockResolvedValue(hall);
    renderWithProviders(
      <Routes>
        <Route path="/locations/new" element={<LocationFormPage />} />
        <Route path="/locations" element={<p>СПИСОК ЛОКАЦІЙ</p>} />
      </Routes>,
      { route: '/locations/new', user: makeUser({ role: 'MODERATOR' }) }
    );
    await userEvent.click(screen.getByRole('button', { name: 'Створити' }));
    expect(await screen.findByText('Вкажіть адресу')).toBeInTheDocument();
    expect(screen.getByText('Місткість має бути додатною')).toBeInTheDocument(); // порожня місткість
    expect(create).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Назва'), 'Зал');
    await userEvent.type(screen.getByLabelText('Адреса'), 'вул. Волі, 10');
    await userEvent.type(screen.getByLabelText('Місто'), 'Луцьк');
    await userEvent.type(screen.getByLabelText('Місткість'), '120');
    await userEvent.click(screen.getByRole('button', { name: 'Створити' }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({
        name: 'Зал',
        address: 'вул. Волі, 10',
        city: 'Луцьк',
        capacity: 120,
      })
    );
    expect(await screen.findByText('СПИСОК ЛОКАЦІЙ')).toBeInTheDocument();
  });
});

describe('Теги', () => {
  const tag: Tag = { id: 1, name: 'backend' };

  it('список із пошуком; видалення тегу підтверджується', async () => {
    const list = vi.spyOn(tagsService, 'list').mockResolvedValue(page([tag]));
    const remove = vi.spyOn(tagsService, 'remove').mockResolvedValue();
    renderWithProviders(
      <Routes>
        <Route path="/tags" element={<TagsListPage />} />
      </Routes>,
      { route: '/tags', user: makeUser({ role: 'ADMIN' }) }
    );
    expect(await screen.findByText('#backend')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox'), 'back');
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'back' }),
        expect.anything()
      )
    );

    await userEvent.click(screen.getByRole('button', { name: 'Видалити' }));
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Видалити' })
    );
    await waitFor(() => expect(remove).toHaveBeenCalledWith(1));
  });

  it('форма: назва переводиться в нижній регістр; дублікат (409) показується як помилка форми', async () => {
    const create = vi
      .spyOn(tagsService, 'create')
      .mockRejectedValueOnce(new ApiRequestError('Запис з таким значенням вже існує', 409));
    renderWithProviders(
      <Routes>
        <Route path="/tags/new" element={<TagFormPage />} />
      </Routes>,
      { route: '/tags/new', user: makeUser({ role: 'MODERATOR' }) }
    );
    await userEvent.type(screen.getByLabelText('Назва'), 'BackEnd');
    await userEvent.click(screen.getByRole('button', { name: 'Створити' }));
    await waitFor(() => expect(create).toHaveBeenCalledWith({ name: 'backend' }));
    expect(await screen.findByText('Запис з таким значенням вже існує')).toBeInTheDocument();
  });
});

describe('Користувачі (ADMIN)', () => {
  const me = makeUser({ id: 1, name: 'Admin' });
  const other = makeUser({ id: 2, name: 'Olena', email: 'olena@x.com', role: 'MODERATOR' });

  it('таблиця з ролями; власний обліковий запис видалити не можна; фільтр за роллю', async () => {
    const list = vi.spyOn(usersService, 'list').mockResolvedValue(page([me, other]));
    renderWithProviders(
      <Routes>
        <Route path="/users" element={<UsersListPage />} />
      </Routes>,
      { route: '/users', user: me }
    );
    expect(await screen.findByText('Olena')).toBeInTheDocument();
    expect(screen.getByText('Модератор')).toBeInTheDocument();

    const rows = screen.getAllByRole('row').slice(1);
    expect(within(rows[0]!).getByRole('button', { name: 'Видалити' })).toBeDisabled(); // це я
    expect(within(rows[1]!).getByRole('button', { name: 'Видалити' })).toBeEnabled();

    await userEvent.selectOptions(screen.getByLabelText('Роль'), 'MODERATOR');
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ role: 'MODERATOR' }),
        expect.anything()
      )
    );
  });

  it('створення вимагає пароль, а редагування — ні (порожній пароль не надсилається)', async () => {
    const create = vi.spyOn(usersService, 'create').mockResolvedValue(other);
    const update = vi.spyOn(usersService, 'update').mockResolvedValue(other);
    vi.spyOn(usersService, 'get').mockResolvedValue(other);
    const routes = (
      <Routes>
        <Route path="/users/new" element={<UserFormPage />} />
        <Route path="/users/:id/edit" element={<UserFormPage />} />
        <Route path="/users" element={<p>СПИСОК</p>} />
      </Routes>
    );

    const { unmount } = renderWithProviders(routes, { route: '/users/new', user: me });
    await userEvent.type(screen.getByLabelText("Ім'я"), 'New User');
    await userEvent.type(screen.getByLabelText('Email'), 'new@x.com');
    await userEvent.click(screen.getByRole('button', { name: 'Створити' }));
    expect(await screen.findByText('Вкажіть пароль')).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Пароль'), 'longenough1');
    await userEvent.click(screen.getByRole('button', { name: 'Створити' }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({
        name: 'New User',
        email: 'new@x.com',
        role: 'USER',
        password: 'longenough1',
      })
    );
    unmount();

    renderWithProviders(routes, { route: '/users/2/edit', user: me });
    expect(await screen.findByLabelText("Ім'я")).toHaveValue('Olena');
    expect(screen.getByLabelText('Роль')).toHaveValue('MODERATOR');
    await userEvent.click(screen.getByRole('button', { name: 'Зберегти' }));
    await waitFor(() => expect(update).toHaveBeenCalledOnce());
    expect(update).toHaveBeenCalledWith(2, {
      name: 'Olena',
      email: 'olena@x.com',
      role: 'MODERATOR',
    }); // без password
  });
});

describe('Квитки', () => {
  const ticket = (
    id: number,
    status: TicketWithRelations['status'],
    userName = 'Anna'
  ): TicketWithRelations => ({
    id,
    status,
    eventId: 1,
    userId: 5,
    createdAt: '2030-01-01T10:00:00Z',
    event: { id: 1, title: 'Node.js Meetup', startsAt: '2030-01-20T18:00:00Z' },
    user: { id: 5, name: userName, email: 'a@x.com' },
  });
  const renderTickets = (role: 'USER' | 'ADMIN') =>
    renderWithProviders(
      <Routes>
        <Route path="/tickets" element={<TicketsListPage />} />
      </Routes>,
      { route: '/tickets', user: makeUser({ role, id: 5 }) }
    );

  it('показує статуси; скасувати можна лише активний квиток; фільтр за статусом', async () => {
    const list = vi
      .spyOn(ticketsService, 'list')
      .mockResolvedValue(page([ticket(1, 'RESERVED'), ticket(2, 'CANCELLED')]));
    const cancel = vi
      .spyOn(ticketsService, 'cancel')
      .mockResolvedValue(ticket(1, 'CANCELLED') as never);
    renderTickets('USER');
    expect(await screen.findAllByRole('link', { name: 'Node.js Meetup' })).toHaveLength(2);
    expect(within(screen.getByRole('table')).getByText('Заброньовано')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Мої квитки');
    expect(screen.getAllByRole('button', { name: 'Скасувати' })).toHaveLength(1);
    expect(screen.queryByRole('columnheader', { name: 'Учасник' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Скасувати' }));
    await waitFor(() => expect(cancel).toHaveBeenCalledWith(1));

    await userEvent.selectOptions(screen.getByLabelText('Статус'), 'PAID');
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'PAID' }),
        expect.anything()
      )
    );
  });

  it('ADMIN бачить усі квитки зі стовпцем «Учасник»', async () => {
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([ticket(1, 'PAID', 'Ivan')]));
    renderTickets('ADMIN');
    expect(await screen.findByText('Ivan')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Усі квитки');
  });

  it('порожній список підказує знайти подію', async () => {
    vi.spyOn(ticketsService, 'list').mockResolvedValue(page([]));
    renderTickets('USER');
    expect(await screen.findByText('Квитків поки немає')).toBeInTheDocument();
  });
});

describe('DashboardPage', () => {
  const total = (n: number) => page([], { total: n });
  const renderDash = (role: 'USER' | 'MODERATOR' | 'ADMIN') =>
    renderWithProviders(<DashboardPage />, { user: makeUser({ role, name: 'Anna' }) });

  it('звичайний користувач: вітання, його показники та доступні розділи; статистика не запитується', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(total(7));
    vi.spyOn(ticketsService, 'list').mockResolvedValue(total(2));
    const overview = vi.spyOn(statsService, 'overview');
    renderDash('USER');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Вітаємо, Anna!');
    expect(await screen.findByText('7')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Користувачі/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Усього подій')).not.toBeInTheDocument();
    expect(overview).not.toHaveBeenCalled();
  });

  it('модератор додатково бачить загальну статистику', async () => {
    vi.spyOn(eventsService, 'list').mockResolvedValue(total(7));
    vi.spyOn(ticketsService, 'list').mockResolvedValue(total(2));
    vi.spyOn(statsService, 'overview').mockResolvedValue({
      totals: { events: 42, upcoming: 7, users: 15, tickets: 90 },
      topEvents: [{ id: 9, title: 'Найпопулярніша подія', sold: 33, revenue: 4950 }],
      ticketsByStatus: [{ status: 'PAID', count: 33 }],
      eventsByMonth: [{ month: '2030-01', count: 4 }],
    });
    renderDash('MODERATOR');
    expect(await screen.findByText('42')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Найпопулярніша подія' })).toHaveAttribute(
      'href',
      '/events/9'
    );
    expect(screen.getByText('33 кв.')).toBeInTheDocument();
  });
});
