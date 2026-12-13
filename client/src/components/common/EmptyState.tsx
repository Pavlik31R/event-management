import type { ReactNode } from 'react';

export default function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 px-6 py-12 text-center dark:border-gray-700">
      <p className="text-lg font-medium">{title}</p>
      {children && <div className="mt-2 text-gray-600 dark:text-gray-400">{children}</div>}
    </div>
  );
}
