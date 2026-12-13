/**
 * Впорядковує елементи за збереженим порядком ключів. Елементи, яких немає у збереженому порядку
 * (наприклад, новий розділ), ідуть в кінці в початковому порядку; зайві ключі ігноруються.
 */
export function applyOrder<T>(items: T[], order: string[], getKey: (item: T) => string): T[] {
  const rank = new Map(order.map((key, index) => [key, index]));
  return items
    .map((item, index) => ({
      item,
      index,
      rank: rank.get(getKey(item)) ?? Number.POSITIVE_INFINITY,
    }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ item }) => item);
}
