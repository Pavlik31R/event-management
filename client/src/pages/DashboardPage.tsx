import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import Badge from '@/components/common/Badge';
import DataList from '@/components/common/DataList';
import ErrorMessage from '@/components/common/ErrorMessage';
import Loading from '@/components/common/Loading';
import PageHeader from '@/components/common/PageHeader';
import SortableList from '@/components/common/SortableList';
import Tabs from '@/components/common/Tabs';
import { NAV_ITEMS } from '@/constants/navigation';
import { useUrlState } from '@/hooks/useUrlState';
import { events, tickets, useStatsOverview } from '@/queries';
import { selectUser, useAuthStore } from '@/stores/authStore';
import { selectOnlineCount, usePresenceStore } from '@/stores/presenceStore';
import { useUiStore } from '@/stores/uiStore';
import { applyOrder, formatPrice, isStaff, startOfToday } from '@/utils';

// Recharts важкий: графіки потрапляють в окремий chunk і завантажуються лише на вкладці «Графіки»
const StatsCharts = lazy(() => import('@/components/charts/StatsCharts'));

const DEFAULTS = { tab: 'overview' };

const descriptions: Record<string, string> = {
  '/events': 'Перегляд, пошук і реєстрація на події',
  '/calendar': 'Події за датами в календарі',
  '/tickets': 'Ваші реєстрації та їх статус',
  '/notifications': 'Історія сповіщень',
  '/locations': 'Місця проведення подій',
  '/tags': 'Теги для класифікації подій',
  '/users': 'Керування користувачами та ролями',
};

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-primary-600 dark:text-primary-400">{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuthStore(selectUser);
  const staff = isStaff(user);
  const { state, update } = useUrlState(DEFAULTS);

  // Лише total із пагінації: limit=1, щоб не завантажувати зайвого
  const upcoming = events.useList({ limit: 1, from: startOfToday() });
  const myTickets = tickets.useList({ limit: 1, userId: user?.id });
  const stats = useStatsOverview(staff);
  const online = usePresenceStore(selectOnlineCount);
  const presenceKnown = usePresenceStore((s) => s.isKnown);

  const sectionOrder = useUiStore((s) => s.sectionOrder);
  const setSectionOrder = useUiStore((s) => s.setSectionOrder);
  const sections = applyOrder(
    NAV_ITEMS.filter(
      (item) =>
        item.to !== '/dashboard' && (!item.roles || (user && item.roles.includes(user.role)))
    ),
    sectionOrder,
    (item) => item.to
  );

  const dash = (value: number | undefined) => value ?? '…';

  const overview = (
    <>
      <section aria-label="Показники" className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Майбутніх подій" value={dash(upcoming.data?.pagination.total)} />
        <StatCard label="Мої квитки" value={dash(myTickets.data?.pagination.total)} />
        <StatCard label="Зараз онлайн" value={presenceKnown ? online : '…'} />
        {staff && <StatCard label="Усього подій" value={dash(stats.data?.totals.events)} />}
        {staff && <StatCard label="Користувачів" value={dash(stats.data?.totals.users)} />}
      </section>

      {staff && stats.data && stats.data.topEvents.length > 0 && (
        <section aria-labelledby="top-events">
          <h2 id="top-events" className="mb-3 text-xl font-semibold">
            Найпопулярніші події
          </h2>
          <DataList
            items={stats.data.topEvents}
            getId={(event) => event.id}
            renderItem={(event) => (
              <div className="flex items-center justify-between gap-3">
                <Link
                  to={`/events/${event.id}`}
                  className="font-medium hover:text-primary-600 hover:underline"
                >
                  {event.title}
                </Link>
                <span className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <Badge variant="primary">{event.sold} кв.</Badge>
                  {formatPrice(event.revenue)}
                </span>
              </div>
            )}
          />
        </section>
      )}
    </>
  );

  const charts = (
    <>
      {stats.isPending && <Loading />}
      {stats.isError && (
        <ErrorMessage message={stats.error.message} onRetry={() => void stats.refetch()} />
      )}
      {stats.data && (
        <Suspense fallback={<Loading />}>
          <StatsCharts stats={stats.data} />
        </Suspense>
      )}
    </>
  );

  const sectionsTab = (
    <>
      <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
        Змініть порядок розділів: перетягніть за позначку ⠿ або оберіть її клавішею Tab і натисніть
        Пробіл.
      </p>
      <SortableList
        items={sections}
        getId={(item) => item.to}
        getLabel={(item) => item.label}
        onReorder={(items) => setSectionOrder(items.map((item) => item.to))}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        renderItem={(item, handle) => (
          <div className="flex h-full items-start gap-2 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <button
              type="button"
              aria-label={`Перетягнути: ${item.label}`}
              className="mt-0.5 cursor-grab touch-none rounded px-1 text-gray-400 hover:bg-gray-100 active:cursor-grabbing dark:hover:bg-gray-800"
              {...handle}
            >
              ⠿
            </button>
            <Link to={item.to} className="flex-1 hover:text-primary-600">
              <h3 className="mb-1 text-lg font-semibold">
                <span aria-hidden="true">{item.icon}</span> {item.label}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">{descriptions[item.to]}</p>
            </Link>
          </div>
        )}
      />
    </>
  );

  return (
    <div>
      <PageHeader title={`Вітаємо, ${user?.name ?? ''}!`} />
      <Tabs
        selectedKey={state.tab}
        onChange={(tab) => update({ tab })}
        tabs={[
          { key: 'overview', label: 'Огляд', content: overview },
          ...(staff ? [{ key: 'charts', label: 'Графіки', content: charts }] : []),
          { key: 'sections', label: 'Розділи', content: sectionsTab },
        ]}
      />
    </div>
  );
}
