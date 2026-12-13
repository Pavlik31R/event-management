const LOCALE = 'uk-UA';

export function formatDate(iso: string, locale = LOCALE): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(iso));
}

export function formatDateTime(iso: string, locale = LOCALE): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso)
  );
}

/** Приймає і число, і рядок (Prisma Decimal приходить рядком) */
export function formatPrice(value: number | string, currency = 'UAH', locale = LOCALE): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Number(value));
}

export function truncate(text: string, maxLength: number): string {
  return text.length <= maxLength ? text : `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

/** ISO-рядок -> значення для <input type="datetime-local"> у локальному часі (2027-03-10T10:00) */
export function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Початок поточного дня (ISO). Значення стабільне протягом дня, тому підходить для ключів запитів. */
export function startOfToday(): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}
