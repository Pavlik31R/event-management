import { Link } from 'react-router';
import Button from '@/components/common/Button';

interface RowActionsProps {
  viewTo?: string;
  editTo?: string;
  onDelete?: () => void;
  deleteDisabled?: boolean;
}

/** Кнопки «Переглянути / Редагувати / Видалити» для рядка таблиці або картки */
export default function RowActions({ viewTo, editTo, onDelete, deleteDisabled }: RowActionsProps) {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {viewTo && (
        <Link to={viewTo}>
          <Button size="sm" variant="ghost">
            Переглянути
          </Button>
        </Link>
      )}
      {editTo && (
        <Link to={editTo}>
          <Button size="sm" variant="secondary">
            Редагувати
          </Button>
        </Link>
      )}
      {onDelete && (
        <Button size="sm" variant="danger" onClick={onDelete} disabled={deleteDisabled}>
          Видалити
        </Button>
      )}
    </div>
  );
}
