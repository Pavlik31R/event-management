import type { ReactNode } from 'react';

interface DataListProps<T> {
  items: T[];
  getId: (item: T) => string | number;
  renderItem: (item: T) => ReactNode;
  emptyMessage?: string;
}

/** Вертикальний список записів із роздільниками */
export default function DataList<T>({
  items,
  getId,
  renderItem,
  emptyMessage = 'Записів не знайдено',
}: DataListProps<T>) {
  if (items.length === 0) return <p className="py-10 text-center text-gray-500">{emptyMessage}</p>;
  return (
    <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
      {items.map((item) => (
        <li key={getId(item)} className="px-4 py-3">
          {renderItem(item)}
        </li>
      ))}
    </ul>
  );
}
