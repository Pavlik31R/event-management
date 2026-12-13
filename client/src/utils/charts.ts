/** Місяці у форматі YYYY-MM: від `back` місяців тому до `ahead` місяців уперед від заданої дати */
export function monthRange(now: Date, back = 2, ahead = 9): string[] {
  const months: string[] = [];
  for (let offset = -back; offset <= ahead; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}

/** Доповнює дані нулями для місяців без подій, щоб на графіку не було «дірок» */
export function fillMonths(data: { month: string; count: number }[], now = new Date()) {
  const counts = new Map(data.map((row) => [row.month, row.count]));
  return monthRange(now).map((month) => ({ month, count: counts.get(month) ?? 0 }));
}

export function formatMonth(month: string, locale = 'uk-UA'): string {
  const [year = 0, mon = 1] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit' }).format(
    new Date(year, mon - 1, 1)
  );
}
