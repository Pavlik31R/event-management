import type { ReactNode } from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { classNames } from '@/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Для діалогів, що вимагають рішення (підтвердження): role="alertdialog" */
  alert?: boolean;
}

const sizeClasses = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' };

/**
 * Модальне вікно на Headless UI: портал поза основним деревом, утримання фокуса всередині (focus trap),
 * закриття клавішею Escape та кліком по затемненню, блокування прокручування сторінки, ARIA-атрибути.
 * Анімація вмикається атрибутом transition, а стани data-closed описано класами Tailwind.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  alert = false,
}: ModalProps) {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      transition
      role={alert ? 'alertdialog' : 'dialog'}
      className="relative z-50"
    >
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-black/40 duration-200 ease-out data-closed:opacity-0"
      />
      <div className="fixed inset-0 flex items-center justify-center overflow-y-auto p-4">
        <DialogPanel
          transition
          className={classNames(
            'w-full rounded-lg bg-white p-6 shadow-xl duration-200 ease-out',
            'data-closed:scale-95 data-closed:opacity-0 motion-reduce:transition-none dark:bg-gray-900',
            sizeClasses[size]
          )}
        >
          <DialogTitle className="mb-4 text-xl font-bold">{title}</DialogTitle>
          {children}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
