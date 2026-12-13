import { usePageTitle } from '@/hooks/usePageTitle';
import { Link } from 'react-router';

export default function ForbiddenPage() {
  usePageTitle('Недостатньо прав');
  return (
    <div className="py-16 text-center">
      <p className="text-6xl font-bold text-red-600">403</p>
      <h1 className="mt-4 text-2xl font-semibold">Недостатньо прав</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-400">
        У вашої ролі немає доступу до цієї сторінки.
      </p>
      <Link to="/dashboard" className="mt-6 inline-block text-primary-600 hover:underline">
        ← До панелі керування
      </Link>
    </div>
  );
}
