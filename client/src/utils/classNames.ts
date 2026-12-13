type ClassValue = string | false | null | undefined;

/** Об'єднує класи, ігноруючи порожні значення: classNames('a', cond && 'b') */
export function classNames(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
