import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { getErrorMessage } from '@/services/errors';

interface FetchState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
}

/**
 * Завантажує дані й скасовує запит при розмонтуванні.
 * fetcher має бути стабільним (функція поза компонентом або useCallback), інакше запит повторюватиметься.
 */
export function useFetch<T>(fetcher: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<FetchState<T>>({ data: null, error: null, isLoading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetcher(controller.signal)
      .then((data) => setState({ data, error: null, isLoading: false }))
      .catch((error: unknown) => {
        if (axios.isCancel(error)) return;
        setState({ data: null, error: getErrorMessage(error), isLoading: false });
      });
    return () => controller.abort();
  }, [fetcher, attempt]);

  /** Повторює запит (наприклад, після помилки) */
  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: null, isLoading: true }));
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, reload };
}
