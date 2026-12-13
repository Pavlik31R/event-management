/** Номери сторінок із «вікном» навколо поточної: 1 … 4 5 [6] 7 8 … 20 */
export function pageWindow(page: number, totalPages: number, radius = 2): (number | '…')[] {
  const pages: (number | '…')[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= radius) pages.push(p);
    else if (pages.at(-1) !== '…') pages.push('…');
  }
  return pages;
}
