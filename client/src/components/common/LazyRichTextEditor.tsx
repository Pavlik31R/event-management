import { lazy, Suspense } from 'react';
import Textarea from './Textarea';

// Редактор (ProseMirror) важкий: завантажується окремим chunk лише у формах, де він потрібен
const RichTextEditor = lazy(() => import('./RichTextEditor'));

interface LazyRichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  label: string;
  id?: string | undefined;
  error?: string | undefined;
}

/** Поки редактор завантажується, показуємо звичайне текстове поле з тим самим значенням */
export default function LazyRichTextEditor(props: LazyRichTextEditorProps) {
  return (
    <Suspense
      fallback={
        <Textarea id={props.id} defaultValue={props.value} readOnly aria-label={props.label} />
      }
    >
      <RichTextEditor {...props} />
    </Suspense>
  );
}
