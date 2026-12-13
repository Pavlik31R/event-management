import { useEffect } from 'react';
import { APP_NAME } from '@/constants';

/** Заголовок вкладки браузера: «Сторінка · Назва застосунку» (корисно для історії, закладок і SEO) */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
  }, [title]);
}
