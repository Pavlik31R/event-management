import type { ComponentProps } from 'react';
import { classNames } from '@/utils';
import { controlClass } from './controlClass';

interface TextareaProps extends ComponentProps<'textarea'> {
  error?: string | undefined;
}

export default function Textarea({ className, error, id, ...props }: TextareaProps) {
  const errorId = error && id ? `${id}-error` : undefined;
  return (
    <div className="w-full">
      <textarea
        id={id}
        rows={4}
        className={classNames(controlClass(!!error), className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
