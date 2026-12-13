import { describe, expect, it } from 'vitest';
import {
  canManageEvent,
  classNames,
  formatPrice,
  pageWindow,
  toDateTimeLocal,
  truncate,
} from '@/utils';
import { makeUser } from '@/test/utils';

describe('utils', () => {
  it('classNames ігнорує порожні значення', () => {
    expect(classNames('a', false, null, undefined, 'b')).toBe('a b');
  });

  it('truncate скорочує довгий текст і не чіпає короткий', () => {
    expect(truncate('hello', 10)).toBe('hello');
    expect(truncate('hello world', 6)).toBe('hello…');
  });

  it('formatPrice приймає рядок (Prisma Decimal) і форматує гривню', () => {
    expect(formatPrice('100')).toMatch(/100/);
    expect(formatPrice(1500)).toMatch(/1\s?500/);
    expect(formatPrice('100')).toMatch(/₴|UAH/);
  });

  it('toDateTimeLocal дає значення для datetime-local у локальному часі і зворотно сумісне з Date', () => {
    const iso = '2030-03-10T10:30:00.000Z';
    const local = toDateTimeLocal(iso);
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(new Date(local).toISOString()).toBe(iso);
  });

  it('pageWindow показує вікно навколо поточної сторінки та пропуски', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(10, 20)).toEqual([1, '…', 8, 9, 10, 11, 12, '…', 20]);
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, '…', 20]);
  });

  it('canManageEvent: адміністратор — усі події, модератор — лише власні, користувач — жодної', () => {
    const event = { organizerId: 5 };
    expect(canManageEvent(makeUser({ role: 'ADMIN', id: 1 }), event)).toBe(true);
    expect(canManageEvent(makeUser({ role: 'MODERATOR', id: 5 }), event)).toBe(true);
    expect(canManageEvent(makeUser({ role: 'MODERATOR', id: 6 }), event)).toBe(false);
    expect(canManageEvent(makeUser({ role: 'USER', id: 5 }), event)).toBe(false);
    expect(canManageEvent(null, event)).toBe(false);
  });
});
