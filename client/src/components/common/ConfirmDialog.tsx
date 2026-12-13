import { Description } from '@headlessui/react';
import Button from './Button';
import Modal from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Підтвердження небезпечної дії (заміна window.confirm): доступне з клавіатури, не блокує потік виконання */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Видалити',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={open} onClose={onCancel} title={title} size="sm" alert>
      <Description className="mb-6 text-gray-600 dark:text-gray-400">{message}</Description>
      <div className="flex justify-end gap-3">
        {/* data-autofocus: у фокусі безпечна дія */}
        <Button data-autofocus variant="secondary" onClick={onCancel} disabled={isLoading}>
          Скасувати
        </Button>
        <Button variant="danger" onClick={onConfirm} isLoading={isLoading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
