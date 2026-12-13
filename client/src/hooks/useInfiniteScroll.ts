import { useEffect, useState } from 'react';

interface InfiniteScrollOptions {
  hasNextPage: boolean;
  isFetching: boolean;
  fetchNextPage: () => unknown;
}

/**
 * Нескінченне прокручування: повертає ref для елемента-«сторожа» в кінці списку. Коли він з'являється
 * у видимій області (із запасом 200 px), завантажується наступна сторінка. Спостерігач створюється заново
 * після кожного завантаження, тож якщо «сторож» усе ще видимий (короткий список), підвантаження триває.
 */
export function useInfiniteScroll({
  hasNextPage,
  isFetching,
  fetchNextPage,
}: InfiniteScrollOptions) {
  const [node, setNode] = useState<Element | null>(null);

  useEffect(() => {
    if (!node || !hasNextPage || isFetching || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage();
      },
      { rootMargin: '200px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, hasNextPage, isFetching, fetchNextPage]);

  return setNode;
}
