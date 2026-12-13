import { describe, expect, it } from 'vitest';
import { applyOrder } from './order';

const items = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
const keys = (list: { key: string }[]) => list.map((i) => i.key);

describe('applyOrder', () => {
  it('впорядковує елементи за збереженим порядком', () => {
    expect(keys(applyOrder(items, ['c', 'a', 'b'], (i) => i.key))).toEqual(['c', 'a', 'b']);
  });

  it('елементи, яких немає у збереженому порядку, ідуть в кінці в початковому порядку', () => {
    expect(keys(applyOrder(items, ['c'], (i) => i.key))).toEqual(['c', 'a', 'b']);
  });

  it('зайві ключі ігноруються, а порожній порядок нічого не змінює', () => {
    expect(keys(applyOrder(items, ['x', 'b'], (i) => i.key))).toEqual(['b', 'a', 'c']);
    expect(keys(applyOrder(items, [], (i) => i.key))).toEqual(['a', 'b', 'c']);
  });

  it('не змінює вихідний масив', () => {
    applyOrder(items, ['c', 'b', 'a'], (i) => i.key);
    expect(keys(items)).toEqual(['a', 'b', 'c']);
  });
});
