import { Suspense, useCallback, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import Loading from '@/components/common/Loading';
import OfflineBanner from '@/components/common/OfflineBanner';
import PageTransition from '@/components/common/PageTransition';
import { useNotificationsRealtime } from '@/hooks/useNotificationsRealtime';
import { usePresence } from '@/hooks/usePresence';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { useSocketConnection } from '@/hooks/useSocketConnection';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

/**
 * Каркас панелі керування. Тут (один раз) налаштовується все, що належить застосунку, а не окремій
 * сторінці: з'єднання Socket.io, оновлення кешу за подіями сервера, сповіщення та онлайн-статус.
 */
export default function DashboardLayout() {
  useSocketConnection();
  useRealtimeSync();
  useNotificationsRealtime();
  usePresence();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 lg:flex dark:bg-gray-950 dark:text-gray-100">
      <Sidebar open={sidebarOpen} onClose={closeSidebar} />
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <TopBar onMenuClick={() => setSidebarOpen(true)} menuOpen={sidebarOpen} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {/* key скидає стан Error Boundary при переході на іншу сторінку */}
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<Loading />}>
              <PageTransition transitionKey={pathname}>
                <Outlet />
              </PageTransition>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
