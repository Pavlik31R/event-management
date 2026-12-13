// @vitest-environment node
/**
 * Інтеграційні тести: ті самі сервіси та interceptors, що й у застосунку, проти РЕАЛЬНОГО сервера
 * (лабораторні 1-3). За замовчуванням пропускаються. Запуск:
 *   (сервер запущено, виконано npm run seed у server/)
 *   VITE_INTEGRATION=1 VITE_API_URL=http://localhost:3000/api npm run test:integration
 */
import { afterAll, describe, expect, it } from 'vitest';
import { authService } from '@/services/auth';
import { ApiRequestError } from '@/services/errors';
import { eventsService } from '@/services/events';
import { locationsService } from '@/services/locations';
import { statsService } from '@/services/stats';
import { tagsService } from '@/services/tags';
import { ticketsService } from '@/services/tickets';
import { usersService } from '@/services/users';
import { useAuthStore } from '@/stores/authStore';

const login = (email: string) => authService.login({ email, password: 'password123' });
const rejected = async (promise: Promise<unknown>) =>
  (await promise.then(
    () => null,
    (e) => e
  )) as ApiRequestError;

describe.skipIf(!import.meta.env.VITE_INTEGRATION)('клієнт проти реального API', () => {
  const stamp = Date.now();
  const created = { locationId: 0, tagId: 0, eventId: 0, userId: 0 };

  afterAll(async () => {
    await login('admin@example.com');
    await eventsService.remove(created.eventId).catch(() => {});
    await usersService.remove(created.userId).catch(() => {});
    await tagsService.remove(created.tagId).catch(() => {});
    await locationsService.remove(created.locationId).catch(() => {});
  });

  it('вхід: сесія потрапляє у сховище Zustand, помилковий пароль дає зрозуміле повідомлення', async () => {
    const wrong = await rejected(
      authService.login({ email: 'admin@example.com', password: 'wrongpassword' })
    );
    expect(wrong).toBeInstanceOf(ApiRequestError);
    expect(wrong).toMatchObject({ status: 401, message: 'Невірний email або пароль' });
    expect(useAuthStore.getState().accessToken).toBeNull(); // 401 на /auth/login сесію не чіпає

    const user = await login('admin@example.com');
    expect(user.role).toBe('ADMIN');
    expect(useAuthStore.getState()).toMatchObject({ user: { email: 'admin@example.com' } });
    expect(useAuthStore.getState().refreshToken).toBeTruthy();
  });

  it('CRUD довідників: локація і тег (форма відповіді { data })', async () => {
    await login('admin@example.com'); // setup.ts очищає сесію після кожного тесту, тому кожен тест входить сам
    const location = await locationsService.create({
      name: `Зал ${stamp}`,
      address: 'вул. Тестова, 1',
      city: 'ТестСіті',
      capacity: 50,
    });
    created.locationId = location.id;
    expect(location).toMatchObject({ name: `Зал ${stamp}`, capacity: 50 });

    const updated = await locationsService.update(location.id, { capacity: 80 });
    expect(updated.capacity).toBe(80);
    expect((await locationsService.get(location.id)).capacity).toBe(80);

    const list = await locationsService.list({ q: `Зал ${stamp}`, limit: 5 });
    expect(list.pagination).toMatchObject({ page: 1, limit: 5, total: 1 });

    const tag = await tagsService.create({ name: `Tag${stamp}` });
    created.tagId = tag.id;
    expect(tag.name).toBe(`tag${stamp}`); // сервер переводить назву в нижній регістр

    const duplicate = await rejected(tagsService.create({ name: `TAG${stamp}` }));
    expect(duplicate).toMatchObject({ status: 409 });
  });

  it('події: створення з тегами, типи відповіді, пошук, фільтри, сортування, помилки валідації', async () => {
    await login('admin@example.com');
    const event = await eventsService.create({
      title: `Подія ${stamp}`,
      description: 'Інтеграційний тест',
      startsAt: '2031-05-01T10:00:00.000Z',
      endsAt: '2031-05-01T12:00:00.000Z',
      price: 150,
      locationId: created.locationId,
      tagIds: [created.tagId],
    });
    created.eventId = event.id;
    expect(typeof event.price).toBe('string'); // Prisma Decimal приходить рядком
    expect(event.price).toBe('150');
    expect(event.tags.map((t) => t.id)).toEqual([created.tagId]);
    expect(event.location.id).toBe(created.locationId);
    expect(event.organizer.name).toBe('Admin');

    const byQuery = await eventsService.list({ q: `Подія ${stamp}` });
    expect(byQuery.data.map((e) => e.id)).toEqual([event.id]);
    const byTag = await eventsService.list({
      tag: `tag${stamp}`,
      locationId: created.locationId,
      minPrice: 100,
      maxPrice: 200,
    });
    expect(byTag.pagination.total).toBe(1);
    const none = await eventsService.list({ tag: `tag${stamp}`, maxPrice: 10 });
    expect(none.pagination.total).toBe(0);
    const sorted = await eventsService.list({ sortBy: 'price', order: 'desc', limit: 3 });
    const prices = sorted.data.map((e) => Number(e.price));
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
    const upcoming = await eventsService.list({
      from: '2031-01-01T00:00:00.000Z',
      q: `Подія ${stamp}`,
    });
    expect(upcoming.pagination.total).toBe(1);

    const patched = await eventsService.update(event.id, { price: 0, tagIds: [] });
    expect(patched.price).toBe('0');
    expect(patched.tags).toEqual([]);

    const invalid = await rejected(
      eventsService.create({
        title: 'Некоректна',
        startsAt: '2031-05-01T12:00:00.000Z',
        endsAt: '2031-05-01T10:00:00.000Z',
        locationId: created.locationId,
      })
    );
    expect(invalid).toMatchObject({ status: 400, message: 'Помилка валідації' });
    expect(invalid.details?.some((d) => d.field === 'endsAt')).toBe(true);

    expect(await rejected(eventsService.get(999_999))).toMatchObject({ status: 404 });
    expect((await eventsService.availability(event.id)).capacity).toBe(80);
  });

  it('квитки: реєстрація, вільні місця, дубль (409), скасування, видалення; користувач бачить лише свої', async () => {
    await login('user@example.com');
    const me = useAuthStore.getState().user!;

    const ticket = await ticketsService.create({ eventId: created.eventId });
    expect(ticket).toMatchObject({ status: 'RESERVED', eventId: created.eventId, userId: me.id });
    expect((await eventsService.availability(created.eventId)).taken).toBe(1);
    expect(await rejected(ticketsService.create({ eventId: created.eventId }))).toMatchObject({
      status: 409,
    });

    const mine = await ticketsService.list({ eventId: created.eventId, userId: me.id });
    expect(mine.data).toHaveLength(1);
    expect(mine.data[0]?.event.title).toBe(`Подія ${stamp}`); // зв'язки event і user у відповіді
    expect(mine.data[0]?.user.id).toBe(me.id);

    const cancelled = await ticketsService.cancel(ticket.id);
    expect(cancelled.status).toBe('CANCELLED');
    expect((await eventsService.availability(created.eventId)).taken).toBe(0);

    // права: звичайний користувач не може створювати події та бачити інших користувачів
    expect(
      await rejected(
        eventsService.create({
          title: 'X',
          startsAt: '2031-05-01T10:00:00.000Z',
          endsAt: '2031-05-01T12:00:00.000Z',
          locationId: created.locationId,
        })
      )
    ).toMatchObject({ status: 403 });
    expect(await rejected(usersService.list())).toMatchObject({
      status: 403,
      message: 'Недостатньо прав для виконання цієї операції',
    });
  });

  it('модератор: може створювати довідники, але не видаляти їх і не змінювати чужі події', async () => {
    await login('moderator@example.com');
    const tempTag = await tagsService.create({ name: `mod${stamp}` });
    expect(await rejected(tagsService.remove(tempTag.id))).toMatchObject({ status: 403 });
    expect(await rejected(eventsService.update(created.eventId, { price: 5 }))).toMatchObject({
      status: 403,
    });
    await login('admin@example.com');
    await tagsService.remove(tempTag.id);
  });

  it('користувачі (ADMIN): список без пароля, створення з роллю, редагування, видалення; статистика', async () => {
    await login('admin@example.com');
    const list = await usersService.list({ limit: 100 });
    expect(list.data.length).toBeGreaterThan(0);
    expect(list.data.every((u) => !('password' in u))).toBe(true);

    const user = await usersService.create({
      name: 'Interim',
      email: `int${stamp}@example.com`,
      password: 'longenough1',
      role: 'MODERATOR',
    });
    created.userId = user.id;
    expect(user.role).toBe('MODERATOR');
    expect((await usersService.update(user.id, { name: 'Renamed' })).name).toBe('Renamed');
    expect(
      (await usersService.list({ role: 'MODERATOR', q: `int${stamp}` })).pagination.total
    ).toBe(1);

    const stats = await statsService.overview();
    expect(stats.totals.events).toBeGreaterThan(0);
    expect(Array.isArray(stats.topEvents)).toBe(true);
  });

  it('refresh: прострочений access-токен тихо оновлюється, запит повторюється, refresh-токен ротується', async () => {
    await login('user@example.com');
    const before = useAuthStore.getState();
    useAuthStore.setState({ accessToken: 'прострочений.токен' }); // імітуємо спливання 15 хвилин

    const list = await ticketsService.list({ limit: 1 }); // 401 -> refresh -> повтор
    expect(list.pagination).toBeDefined();
    const after = useAuthStore.getState();
    expect(after.accessToken).not.toBe('прострочений.токен');
    expect(after.refreshToken).not.toBe(before.refreshToken); // ротація
    expect(after.user?.email).toBe('user@example.com');
  });

  it('паралельні запити з простроченим токеном ділять одне оновлення (інакше ротація скасувала б сесію)', async () => {
    await login('user@example.com');
    useAuthStore.setState({ accessToken: 'прострочений.токен' });
    const results = await Promise.all([
      ticketsService.list({ limit: 1 }),
      ticketsService.list({ limit: 2 }),
      eventsService.availability(created.eventId),
    ]);
    expect(results).toHaveLength(3);
    expect(useAuthStore.getState().accessToken).toBeTruthy();
  });

  it('недійсний refresh-токен: сесія завершується, помилка зрозуміла', async () => {
    await login('user@example.com');
    useAuthStore.setState({ accessToken: 'bad', refreshToken: 'bad' });
    const error = await rejected(ticketsService.list());
    expect(error).toMatchObject({ status: 401 });
    expect(useAuthStore.getState()).toMatchObject({
      user: null,
      accessToken: null,
      refreshToken: null,
    });
  });

  it('вихід відкликає refresh-токен на сервері', async () => {
    await login('user@example.com');
    const { refreshToken } = useAuthStore.getState();
    await authService.logout();
    expect(useAuthStore.getState().accessToken).toBeNull();

    useAuthStore.setState({ accessToken: 'bad', refreshToken }); // спроба скористатися відкликаним токеном
    expect(await rejected(ticketsService.list())).toMatchObject({ status: 401 });
  });
});
