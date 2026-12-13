import DOMPurify from 'dompurify';
import { looksLikeHtml } from '@/utils';

const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'em',
  's',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'h2',
  'h3',
  'hr',
];

/**
 * Відображення вмісту розширеного редактора. HTML завжди проходить санітизацію (DOMPurify із білим списком
 * тегів і без атрибутів): інакше вміст, збережений будь-яким користувачем, міг би виконати чужий скрипт (XSS).
 * Старі описи, збережені звичайним текстом, показуються з розривами рядків.
 */
export default function RichText({ html, className }: { html: string; className?: string }) {
  if (!looksLikeHtml(html))
    return <p className={`whitespace-pre-line ${className ?? ''}`}>{html}</p>;
  const clean = DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR: [] });
  return (
    <div className={`rich-text ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: clean }} />
  );
}
