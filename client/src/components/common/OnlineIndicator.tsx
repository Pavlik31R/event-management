import { usePresenceStore } from '@/stores/presenceStore';
import { classNames } from '@/utils';

interface OnlineIndicatorProps {
  userId: number;
  /** Показувати текстовий підпис поруч із кольоровою точкою */
  showLabel?: boolean;
}

/** Кольорова точка статусу: зелена — онлайн, сіра — офлайн або невідомо (немає з'єднання) */
export default function OnlineIndicator({ userId, showLabel = false }: OnlineIndicatorProps) {
  const isOnline = usePresenceStore((state) => state.online.has(userId));
  const isKnown = usePresenceStore((state) => state.isKnown);
  const label = !isKnown ? 'Статус невідомий' : isOnline ? 'Онлайн' : 'Офлайн';

  return (
    <span className="inline-flex items-center gap-1.5" title={label}>
      <span
        aria-hidden="true"
        className={classNames(
          'size-2.5 rounded-full',
          isKnown && isOnline ? 'bg-green-500' : 'bg-gray-400'
        )}
      />
      <span className={showLabel ? 'text-sm' : 'sr-only'}>{label}</span>
    </span>
  );
}
