import type { ReactNode } from 'react';

interface DataGridProps<T> {
  items: T[];
  getId: (item: T) => string | number;
  renderItem: (item: T) => ReactNode;
  emptyMessage?: string;
}

/** Адаптивна сітка карток: 1 колонка на телефоні, 2 на планшеті, 3 на десктопі */
export default function DataGrid<T>({
  items,
  getId,
  renderItem,
  emptyMessage = 'Записів не знайдено',
}: DataGridProps<T>) {
  if (items.length === 0) return <p className="py-10 text-center text-gray-500">{emptyMessage}</p>;
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={getId(item)} className="flex">
          <div className="flex-1">{renderItem(item)}</div>
        </li>
      ))}
    </ul>
  );
}
