import { useState } from 'react';
import { Link } from 'react-router';
import { DayPicker } from 'react-day-picker';
import { uk } from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import Badge from '@/components/common/Badge';
import ErrorMessage from '@/components/common/ErrorMessage';
import PageHeader from '@/components/common/PageHeader';
import { events } from '@/queries';
import { formatDate, formatPrice, groupEventsByDay, monthBounds, toDateKey } from '@/utils';

/** Календар подій: дні з подіями виділено, вибір дня показує події цього дня */
export default function CalendarPage() {
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [selected, setSelected] = useState<Date | undefined>(() => new Date());

  const { from, to } = monthBounds(month);
  const { data, isError, error, refetch } = events.useList({
    from,
    to,
    limit: 100,
    sortBy: 'startsAt',
  });

  const byDay = groupEventsByDay(data?.data ?? []);
  const eventDays = [...byDay.keys()].map((key) => new Date(`${key}T00:00:00`));
  const dayEvents = selected ? (byDay.get(toDateKey(selected)) ?? []) : [];

  return (
    <div>
      <PageHeader
        title="Календар"
        breadcrumbs={[{ label: 'Панель', to: '/dashboard' }, { label: 'Календар' }]}
      />
      {isError && <ErrorMessage message={error.message} onRetry={() => void refetch()} />}

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <div className="w-fit rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <DayPicker
            mode="single"
            locale={uk}
            weekStartsOn={1}
            month={month}
            onMonthChange={setMonth}
            selected={selected}
            onSelect={setSelected}
            modifiers={{ hasEvents: eventDays }}
            modifiersClassNames={{
              hasEvents:
                'font-bold underline decoration-primary-500 decoration-2 underline-offset-4',
            }}
          />
          <p className="mt-2 text-xs text-gray-500">Підкреслені дні мають події.</p>
        </div>

        <section aria-live="polite" className="min-w-0">
          <h2 className="mb-3 text-xl font-semibold">
            {selected ? formatDate(selected.toISOString()) : 'Оберіть день'}
          </h2>
          {selected && dayEvents.length === 0 && (
            <p className="text-gray-600 dark:text-gray-400">У цей день подій немає.</p>
          )}
          <ul className="space-y-3">
            {dayEvents.map((event) => (
              <li
                key={event.id}
                className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    to={`/events/${event.id}`}
                    className="font-medium hover:text-primary-600 hover:underline"
                  >
                    {event.title}
                  </Link>
                  <Badge variant={Number(event.price) === 0 ? 'success' : 'primary'}>
                    {Number(event.price) === 0 ? 'Безкоштовно' : formatPrice(event.price)}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {new Date(event.startsAt).toLocaleTimeString('uk-UA', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  · {event.location.name}, {event.location.city}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
