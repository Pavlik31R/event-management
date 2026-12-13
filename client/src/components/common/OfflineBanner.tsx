import { useOnlineStatus } from '@/hooks/useOnlineStatus';

/** Попередження про відсутність мережі: у PWA застосунок працює зі збережених даних */
export default function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div
      role="status"
      className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900 dark:bg-amber-900 dark:text-amber-100"
    >
      Немає з’єднання з інтернетом. Показано збережені дані, зміни недоступні.
    </div>
  );
}
