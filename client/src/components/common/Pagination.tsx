import { classNames, pageWindow } from '@/utils';
import Button from './Button';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export default function Pagination({ page, totalPages, onPageChange, disabled }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Пагінація" className="mt-6 flex flex-wrap items-center justify-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled || page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Назад
      </Button>
      {pageWindow(page, totalPages).map((item, index) =>
        item === '…' ? (
          <span key={`gap-${index}`} className="px-1 text-gray-500" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            disabled={disabled}
            aria-label={`Сторінка ${item}`}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onPageChange(item)}
            className={classNames(
              'min-w-9 rounded-md px-2 py-1 text-sm',
              item === page
                ? 'bg-primary-600 font-semibold text-white'
                : 'hover:bg-gray-100 dark:hover:bg-gray-800'
            )}
          >
            {item}
          </button>
        )
      )}
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled || page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Далі
      </Button>
    </nav>
  );
}
