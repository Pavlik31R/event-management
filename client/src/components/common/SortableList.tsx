import type { HTMLAttributes, ReactNode, Ref } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { classNames } from '@/utils';

/** Пропси «ручки» перетягування: розгортаються на кнопку всередині елемента */
export type DragHandleProps = HTMLAttributes<HTMLElement> & { ref: Ref<HTMLButtonElement> };

interface SortableListProps<T> {
  items: T[];
  getId: (item: T) => string;
  /** Назва елемента для озвучування скрінрідером */
  getLabel: (item: T) => string;
  renderItem: (item: T, handle: DragHandleProps) => ReactNode;
  onReorder: (items: T[]) => void;
  className?: string;
}

function SortableRow({
  id,
  children,
}: {
  id: string;
  children: (handle: DragHandleProps, dragging: boolean) => ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  const handle = { ref: setActivatorNodeRef, ...attributes, ...listeners } as DragHandleProps;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={classNames(isDragging && 'relative z-10 opacity-80 shadow-lg')}
    >
      {children(handle, isDragging)}
    </div>
  );
}

/**
 * Список, елементи якого можна впорядковувати перетягуванням (dnd-kit). Перетягування — за «ручку»,
 * тому решта елемента (посилання, кнопки) лишається клікабельною. Доступність: KeyboardSensor дозволяє
 * переміщувати елементи без миші (Пробіл — взяти, стрілки — перемістити, Пробіл — відпустити, Escape — скасувати).
 */
export default function SortableList<T>({
  items,
  getId,
  getLabel,
  renderItem,
  onReorder,
  className,
}: SortableListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const ids = items.map(getId);
  const label = (id: string | number) => {
    const item = items.find((i) => getId(i) === id);
    return item ? getLabel(item) : String(id);
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Взято: ${label(active.id)}`,
    onDragOver: ({ active, over }) =>
      over
        ? `${label(active.id)}: позиція ${ids.indexOf(String(over.id)) + 1} з ${ids.length}`
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${label(active.id)} переміщено на позицію ${ids.indexOf(String(over.id)) + 1}`
        : `${label(active.id)} повернуто на місце`,
    onDragCancel: ({ active }) => `Переміщення скасовано: ${label(active.id)}`,
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    // over === null, якщо елемент відпустили поза списком
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from >= 0 && to >= 0) onReorder(arrayMove(items, from, to));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Щоб перемістити елемент, натисніть Пробіл, стрілками оберіть нову позицію і натисніть Пробіл ще раз. Escape скасовує переміщення.',
        },
      }}
    >
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        <div className={className}>
          {items.map((item) => (
            <SortableRow key={getId(item)} id={getId(item)}>
              {(handle) => renderItem(item, handle)}
            </SortableRow>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
