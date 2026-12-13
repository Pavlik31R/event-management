import type { ReactNode } from 'react';

/**
 * Плавна поява сторінки при переході: CSS-анімація (@theme --animate-page-in), що перезапускається, коли
 * змінюється key. Бібліотеку анімацій (motion, ~70 кБ gzip) свідомо не підключено: для 200-мілісекундної
 * появи вона не виправдана. Користувачам із налаштуванням «зменшити рух» анімація вимикається.
 */
export default function PageTransition({
  children,
  transitionKey,
}: {
  children: ReactNode;
  transitionKey: string;
}) {
  return (
    <div key={transitionKey} className="animate-page-in motion-reduce:animate-none">
      {children}
    </div>
  );
}
