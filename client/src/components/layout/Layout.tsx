import { Outlet, useLocation } from 'react-router';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import OfflineBanner from '@/components/common/OfflineBanner';
import PageTransition from '@/components/common/PageTransition';
import Header from './Header';
import Footer from './Footer';

export default function Layout() {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <OfflineBanner />
      <Header />
      <main className="container mx-auto flex-grow px-4 py-8">
        {/* key скидає стан Error Boundary при переході на іншу сторінку */}
        <ErrorBoundary key={pathname}>
          <PageTransition transitionKey={pathname}>
            <Outlet />
          </PageTransition>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}
