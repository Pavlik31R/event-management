import { classNames } from '@/utils';

interface LoadingProps {
  label?: string;
  className?: string;
}

export default function Loading({ label = 'Завантаження…', className }: LoadingProps) {
  return (
    <div
      role="status"
      className={classNames('flex items-center justify-center gap-3 py-10', className)}
    >
      <span
        className="size-6 animate-spin rounded-full border-2 border-primary-600 border-t-transparent"
        aria-hidden="true"
      />
      <span className="text-gray-600 dark:text-gray-400">{label}</span>
    </div>
  );
}
