import type { ComponentProps, ReactNode } from 'react';
import { classNames } from '@/utils';

interface CardProps extends Omit<ComponentProps<'article'>, 'title'> {
  title?: ReactNode;
  footer?: ReactNode;
  /** Зображення над вмістом картки (без внутрішніх відступів) */
  cover?: ReactNode;
}

export default function Card({ title, footer, cover, className, children, ...props }: CardProps) {
  return (
    <article
      className={classNames(
        'flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm',
        'dark:border-gray-800 dark:bg-gray-900',
        className
      )}
      {...props}
    >
      {cover}
      <div className="flex-1 p-5">
        {title && <h3 className="mb-2 text-lg font-semibold">{title}</h3>}
        {children}
      </div>
      {footer && (
        <div className="border-t border-gray-200 px-5 py-3 text-sm dark:border-gray-800">
          {footer}
        </div>
      )}
    </article>
  );
}
