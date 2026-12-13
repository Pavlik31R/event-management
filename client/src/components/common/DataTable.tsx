import type { ReactNode } from 'react';
import { classNames } from '@/utils';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Поле сортування на сервері (sortBy). Якщо задано, заголовок стає кнопкою */
  sortKey?: string;
  className?: string;
}

export interface SortState {
  sortBy: string;
  order: 'asc' | 'desc';
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string | number;
  sort?: SortState;
  onSortChange?: (sort: SortState) => void;
  caption?: string;
  emptyMessage?: string;
}

export default function DataTable<T>({
  columns,
  rows,
  getRowId,
  sort,
  onSortChange,
  caption,
  emptyMessage = 'Записів не знайдено',
}: DataTableProps<T>) {
  const toggleSort = (sortKey: string) => {
    if (!onSortChange) return;
    const isCurrent = sort?.sortBy === sortKey;
    onSortChange({ sortBy: sortKey, order: isCurrent && sort?.order === 'asc' ? 'desc' : 'asc' });
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <table className="min-w-full text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            {columns.map((column) => {
              const active = column.sortKey !== undefined && sort?.sortBy === column.sortKey;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={
                    active ? (sort?.order === 'asc' ? 'ascending' : 'descending') : undefined
                  }
                  className={classNames(
                    'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500',
                    column.className
                  )}
                >
                  {column.sortKey !== undefined && onSortChange ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(column.sortKey as string)}
                      className="inline-flex items-center gap-1 uppercase hover:text-primary-600"
                    >
                      {column.header}
                      <span aria-hidden="true">
                        {active ? (sort?.order === 'asc' ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-gray-500">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={getRowId(row)} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                {columns.map((column) => (
                  <td key={column.key} className={classNames('px-4 py-3', column.className)}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
