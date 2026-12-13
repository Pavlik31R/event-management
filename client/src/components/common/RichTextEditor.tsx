import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { classNames } from '@/utils';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  label: string;
  /** Для зв'язку з <label> та повідомленням про помилку */
  id?: string | undefined;
  error?: string | undefined;
}

type Editor = NonNullable<ReturnType<typeof useEditor>>;

const BUTTONS = [
  {
    key: 'bold',
    label: 'Жирний',
    text: 'B',
    run: (e: Editor) => e.chain().focus().toggleBold().run(),
    active: 'bold',
  },
  {
    key: 'italic',
    label: 'Курсив',
    text: 'I',
    run: (e: Editor) => e.chain().focus().toggleItalic().run(),
    active: 'italic',
  },
  {
    key: 'h2',
    label: 'Заголовок',
    text: 'H2',
    run: (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    active: 'heading',
  },
  {
    key: 'bullet',
    label: 'Маркований список',
    text: '• —',
    run: (e: Editor) => e.chain().focus().toggleBulletList().run(),
    active: 'bulletList',
  },
  {
    key: 'ordered',
    label: 'Нумерований список',
    text: '1.',
    run: (e: Editor) => e.chain().focus().toggleOrderedList().run(),
    active: 'orderedList',
  },
  {
    key: 'quote',
    label: 'Цитата',
    text: '❝',
    run: (e: Editor) => e.chain().focus().toggleBlockquote().run(),
    active: 'blockquote',
  },
] as const;

/**
 * Розширений текстовий редактор (Tiptap). Важкий (ProseMirror), тому підключається через React.lazy.
 * Посилання вимкнено: це зменшує поверхню XSS. Результат — HTML, який перед показом санітизується (RichText).
 */
export default function RichTextEditor({ value, onChange, label, id, error }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false, underline: false }),
    ],
    content: value,
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
    editorProps: {
      attributes: {
        ...(id && { id }),
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        class: 'rich-text min-h-32 px-3 py-2 focus:outline-none',
      },
    },
  });

  // Стан кнопок (натиснуто / недоступно) оновлюється при кожній зміні виділення
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      active: Object.fromEntries(BUTTONS.map((b) => [b.key, e?.isActive(b.active) ?? false])),
      canUndo: e?.can().undo() ?? false,
      canRedo: e?.can().redo() ?? false,
    }),
  });

  if (!editor) return null;

  const tool =
    'rounded px-2 py-1 text-sm hover:bg-gray-100 disabled:opacity-40 dark:hover:bg-gray-700';

  return (
    <div
      className={classNames(
        'rounded-md border bg-white focus-within:ring-2 focus-within:ring-primary-500 dark:bg-gray-800',
        error ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
      )}
    >
      <div
        role="toolbar"
        aria-label="Форматування тексту"
        className="flex flex-wrap gap-1 border-b border-gray-200 p-1 dark:border-gray-700"
      >
        {BUTTONS.map((b) => (
          <button
            key={b.key}
            type="button"
            aria-label={b.label}
            aria-pressed={state.active[b.key] ?? false}
            className={classNames(
              tool,
              state.active[b.key] &&
                'bg-primary-100 font-semibold text-primary-800 dark:bg-primary-900 dark:text-primary-100'
            )}
            onClick={() => b.run(editor)}
          >
            {b.text}
          </button>
        ))}
        <span className="mx-1 w-px bg-gray-200 dark:bg-gray-700" aria-hidden="true" />
        <button
          type="button"
          aria-label="Скасувати"
          disabled={!state.canUndo}
          className={tool}
          onClick={() => editor.chain().focus().undo().run()}
        >
          ↶
        </button>
        <button
          type="button"
          aria-label="Повторити"
          disabled={!state.canRedo}
          className={tool}
          onClick={() => editor.chain().focus().redo().run()}
        >
          ↷
        </button>
      </div>
      <EditorContent editor={editor} />
      {error && (
        <p
          role="alert"
          className="border-t border-red-200 px-3 py-1 text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}
