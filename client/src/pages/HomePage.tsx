import { usePageTitle } from '@/hooks/usePageTitle';
import { Link } from 'react-router';
import Button from '@/components/common/Button';
import ErrorMessage from '@/components/common/ErrorMessage';
import Loading from '@/components/common/Loading';
import EventCard from '@/components/events/EventCard';
import { useFetch } from '@/hooks/useFetch';
import { eventsService } from '@/services/events';
import { APP_NAME } from '@/constants';
import { selectIsAuthenticated, useAuthStore } from '@/stores/authStore';

// Функція поза компонентом — стабільна, тому useFetch не повторює запит при кожному рендері
const loadUpcomingEvents = (signal: AbortSignal) =>
  eventsService.list({ limit: 6, sortBy: 'startsAt', from: new Date().toISOString() }, signal);

export default function HomePage() {
  usePageTitle('Головна');
  const { data, error, isLoading, reload } = useFetch(loadUpcomingEvents);
  const isAuthenticated = useAuthStore(selectIsAuthenticated);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-primary-600 px-6 py-12 text-white sm:px-10 dark:bg-primary-800">
        <h1 className="mb-3 text-3xl font-bold sm:text-4xl">{APP_NAME}: події поруч із вами</h1>
        <p className="max-w-2xl text-primary-100">
          Переглядайте найближчі події, реєструйтеся та отримуйте сповіщення в реальному часі.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {isAuthenticated ? (
            <Link to="/dashboard">
              <Button variant="secondary">До панелі керування</Button>
            </Link>
          ) : (
            <>
              <Link to="/register">
                <Button variant="secondary">Створити акаунт</Button>
              </Link>
              <Link to="/login">
                <Button variant="ghost" className="text-white hover:bg-white/10 dark:text-white">
                  Увійти
                </Button>
              </Link>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="upcoming">
        <h2 id="upcoming" className="mb-4 text-2xl font-semibold">
          Найближчі події
        </h2>

        {isLoading && <Loading />}
        {error && <ErrorMessage message={error} onRetry={reload} />}
        {data && data.data.length === 0 && (
          <p className="text-gray-600 dark:text-gray-400">Найближчих подій поки немає.</p>
        )}
        {data && data.data.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.data.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
