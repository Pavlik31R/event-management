import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from './auth.schema';
import { eventSchema } from './event.schema';
import { locationSchema } from './location.schema';
import { tagSchema } from './tag.schema';
import { makeUserSchema } from './user.schema';

const messages = (result: {
  success: boolean;
  error?: { issues: { message: string; path: PropertyKey[] }[] };
}) => result.error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`) ?? [];

describe('auth схеми', () => {
  it('login: некоректний email і короткий пароль', () => {
    const r = loginSchema.safeParse({ email: 'bad', password: 'short' });
    expect(messages(r)).toEqual([
      'email: Невірний формат email',
      'password: Пароль має містити мінімум 8 символів',
    ]);
  });

  it('register: паролі мають збігатися, помилка прив’язана до confirmPassword', () => {
    const r = registerSchema.safeParse({
      name: 'Anna',
      email: 'a@b.com',
      password: 'secret123',
      confirmPassword: 'other123',
    });
    expect(messages(r)).toEqual(['confirmPassword: Паролі не збігаються']);
    expect(
      registerSchema.safeParse({
        name: 'Anna',
        email: 'a@b.com',
        password: 'secret123',
        confirmPassword: 'secret123',
      }).success
    ).toBe(true);
  });
});

describe('eventSchema', () => {
  const valid = {
    title: 'Meetup',
    description: '',
    startsAt: '2030-03-10T10:00',
    endsAt: '2030-03-10T12:00',
    price: '',
    locationId: '3',
    tagIds: [1, 2],
  };

  it('перетворює рядки форми: дати в ISO, порожній опис у null, порожню ціну в undefined, id у число', () => {
    const r = eventSchema.parse(valid);
    expect(r.startsAt).toBe(new Date('2030-03-10T10:00').toISOString());
    expect(r.description).toBeNull();
    expect(r.price).toBeUndefined();
    expect(r.locationId).toBe(3);
  });

  it('ціна рядком стає числом, від’ємна — помилка', () => {
    expect(eventSchema.parse({ ...valid, price: '150.5' }).price).toBe(150.5);
    expect(messages(eventSchema.safeParse({ ...valid, price: '-5' }))).toEqual([
      'price: Ціна не може бути від’ємною',
    ]);
  });

  it('завершення не може бути раніше за початок', () => {
    const r = eventSchema.safeParse({ ...valid, endsAt: '2030-03-10T09:00' });
    expect(messages(r)).toEqual(['endsAt: Завершення має бути пізніше за початок']);
  });

  it('локація обов’язкова, дати обов’язкові, назва не коротша за 3 символи', () => {
    const r = eventSchema.safeParse({ ...valid, locationId: '', startsAt: '', title: 'ab' });
    const m = messages(r);
    expect(m).toContain('locationId: Оберіть локацію');
    expect(m).toContain('startsAt: Вкажіть дату й час початку');
    expect(m).toContain('title: Назва має містити мінімум 3 символи');
  });
});

describe('інші схеми', () => {
  it('location: місткість приводиться до числа, нуль і дробове значення відхиляються', () => {
    const base = { name: 'Зал', address: 'вул. Волі', city: 'Луцьк' };
    expect(locationSchema.parse({ ...base, capacity: '120' }).capacity).toBe(120);
    expect(messages(locationSchema.safeParse({ ...base, capacity: '0' }))).toEqual([
      'capacity: Місткість має бути додатною',
    ]);
    expect(messages(locationSchema.safeParse({ ...base, capacity: '2.5' }))).toEqual([
      'capacity: Місткість має бути цілим числом',
    ]);
  });

  it('tag: назва переводиться в нижній регістр', () => {
    expect(tagSchema.parse({ name: '  BackEnd ' }).name).toBe('backend');
  });

  it('user: пароль обов’язковий при створенні, але необов’язковий при редагуванні', () => {
    const data = { name: 'Anna', email: 'a@b.com', role: 'USER', password: '' };
    expect(messages(makeUserSchema(true).safeParse(data))).toEqual(['password: Вкажіть пароль']);
    expect(makeUserSchema(false).parse(data).password).toBeUndefined();
    expect(messages(makeUserSchema(false).safeParse({ ...data, password: 'short' }))).toEqual([
      'password: Пароль має містити мінімум 8 символів',
    ]);
    expect(makeUserSchema(true).safeParse({ ...data, password: 'longenough1' }).success).toBe(true);
    expect(
      makeUserSchema(true).safeParse({ ...data, role: 'ROOT', password: 'longenough1' }).success
    ).toBe(false);
  });
});
