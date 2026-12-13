import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

type UrlState = Record<string, string>;

/**
 * Стан списку (сторінка, пошук, сортування, фільтри) у параметрах адреси.
 * Так посилання на відфільтрований список можна надіслати, а кнопка «Назад» працює очікувано.
 * Значення, що збігаються зі стандартними, у адресу не потрапляють. Зміна фільтра скидає сторінку на першу.
 */
export function useUrlState<T extends UrlState>(defaults: T) {
  const [params, setParams] = useSearchParams();

  const state = { ...defaults };
  for (const key of Object.keys(defaults)) {
    (state as UrlState)[key] = params.get(key) ?? defaults[key] ?? '';
  }

  const update = useCallback(
    (patch: Partial<T>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === '' || value === defaults[key]) next.delete(key);
            else next.set(key, String(value));
          }
          if (!('page' in patch)) next.delete('page');
          return next;
        },
        { replace: true }
      );
    },
    [setParams, defaults]
  );

  const reset = useCallback(() => setParams({}, { replace: true }), [setParams]);

  return { state, update, reset };
}
