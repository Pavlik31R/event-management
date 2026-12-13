import type { ComponentProps } from 'react';
import { classNames } from '@/utils';
import { controlClass } from './controlClass';

interface SelectProps extends ComponentProps<'select'> {
  error?: string | undefined;
}

export default function Select({ className, error, id, children, ...props }: SelectProps) {
  const errorId = error && id ? `${id}-error` : undefined;
  return (
    <div className="w-full">
      <select
        id={id}
        className={classNames(controlClass(!!error), className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
