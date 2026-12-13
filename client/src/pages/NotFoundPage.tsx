import { usePageTitle } from '@/hooks/usePageTitle';
import { Link } from 'react-router';

export default function NotFoundPage() {
  usePageTitle('Сторінку не знайдено');
  return (
    <div className="py-16 text-center">
      <p className="text-6xl font-bold text-primary-600">404</p>
      <h1 className="mt-4 text-2xl font-semibold">Сторінку не знайдено</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-400">
        Можливо, адресу введено неправильно або сторінку видалено.
      </p>
      <Link to="/" className="mt-6 inline-block text-primary-600 hover:underline">
        ← На головну
      </Link>
    </div>
  );
}
