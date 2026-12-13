import type { ComponentProps } from 'react';
import { classNames } from '@/utils';
import { controlClass } from './controlClass';

interface InputProps extends ComponentProps<'input'> {
  /** Текст помилки валідації: підсвічує поле та показується під ним */
  error?: string | undefined;
}

// У React 19 ref передається як звичайний проп, тому forwardRef не потрібен.
// Це важливо для React Hook Form, який зберігає ref поля через register().
export default function Input({ className, error, id, ...props }: InputProps) {
  const errorId = error && id ? `${id}-error` : undefined;
  return (
    <div className="w-full">
      <input
        id={id}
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
