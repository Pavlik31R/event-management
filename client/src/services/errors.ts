import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ValidationIssue } from '@/types';

/** Єдиний тип помилки для всіх запитів: interceptor перетворює на нього помилки Axios */
export class ApiRequestError extends Error {
  readonly status: number | null;
  readonly details: ValidationIssue[] | undefined;

  constructor(message: string, status: number | null, details?: ValidationIssue[]) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.details = details;
  }
}

export function getErrorMessage(error: unknown, fallback = 'Невідома помилка'): string {
  return error instanceof Error ? error.message : fallback;
}

export function statusMessage(status: number): string {
  if (status === 403) return 'Недостатньо прав для цієї дії';
  if (status === 404) return 'Дані не знайдено';
  if (status === 429) return 'Забагато запитів, спробуйте пізніше';
  if (status >= 500) return 'Помилка сервера, спробуйте пізніше';
  return 'Не вдалося виконати запит';
}

/**
 * Переносить помилки валідації сервера (details: [{ field, message }]) на поля форми.
 * Повертає true, якщо хоча б одну помилку прив'язано до поля; інакше — загальна помилка (root).
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[]
): boolean {
  if (!(error instanceof ApiRequestError)) return false;
  let applied = false;
  for (const issue of error.details ?? []) {
    if (fields.includes(issue.field)) {
      setError(issue.field as Path<T>, { message: issue.message });
      applied = true;
    }
  }
  if (!applied) setError('root', { message: error.message });
  return applied;
}
