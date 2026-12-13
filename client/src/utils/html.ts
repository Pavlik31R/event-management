const HAS_TAGS = /<\/?[a-z][\s\S]*>/i;

export const looksLikeHtml = (value: string) => HAS_TAGS.test(value);

/** Звичайний текст із HTML (для скорочених описів у картках): теги прибираються, блоки розділяються пропуском */
export function htmlToText(value: string): string {
  if (!looksLikeHtml(value)) return value;
  const spaced = value.replace(/<\/(p|li|h[1-6]|blockquote|div)>|<br\s*\/?>/gi, ' ');
  const doc = new DOMParser().parseFromString(spaced, 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}
