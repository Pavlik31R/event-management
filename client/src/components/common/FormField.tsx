import { cloneElement, useId, type ReactElement } from 'react';

interface FormFieldProps {
  label: string;
  error?: string | undefined;
  hint?: string;
  /** Один елемент керування (Input, Select, Textarea): отримує id та error */
  children: ReactElement<{ id?: string; error?: string | undefined }>;
}

// Підпис + поле + повідомлення про помилку: прибирає дублювання розмітки в усіх формах
export default function FormField({ label, error, hint, children }: FormFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {cloneElement(children, { id, error })}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
