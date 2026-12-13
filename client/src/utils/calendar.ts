import type { Event } from '@/types';

/** Ключ дня в локальному часі: YYYY-MM-DD (події групуються за днем, який бачить користувач) */
export function toDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Межі місяця для запиту до API: перша мить місяця та остання мить */
export function monthBounds(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  end.setMilliseconds(-1);
  return { from: start.toISOString(), to: end.toISOString() };
}

export function groupEventsByDay(events: Event[]): Map<string, Event[]> {
  const groups = new Map<string, Event[]>();
  for (const event of events) {
    const key = toDateKey(event.startsAt);
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  return groups;
}
