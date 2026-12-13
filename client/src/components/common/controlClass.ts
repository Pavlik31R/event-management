import { classNames } from '@/utils';

/** Спільні класи полів форми (Input, Select, Textarea) */
export const controlClass = (hasError: boolean) =>
  classNames(
    'w-full rounded-md border bg-white px-3 py-2 dark:bg-gray-800',
    'focus:outline-none focus:ring-2 focus:ring-primary-500',
    'disabled:cursor-not-allowed disabled:opacity-60',
    hasError ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
  );
