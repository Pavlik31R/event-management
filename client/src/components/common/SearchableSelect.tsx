import { useState } from 'react';
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from '@headlessui/react';
import { controlClass } from './controlClass';

export interface SelectOption {
  value: string | number;
  label: string;
}

interface SearchableSelectProps {
  label: string;
  options: SelectOption[];
  value: SelectOption | null;
  onChange: (option: SelectOption | null) => void;
  /** Якщо задано, пошук виконує сервер (опції приходять уже відфільтровані), інакше фільтруємо локально */
  onQueryChange?: (query: string) => void;
  placeholder?: string;
  emptyText?: string;
  isLoading?: boolean;
}

/** Випадний список із пошуком (Combobox): навігація стрілками, Enter — вибрати, Escape — закрити */
export default function SearchableSelect({
  label,
  options,
  value,
  onChange,
  onQueryChange,
  placeholder = 'Почніть вводити…',
  emptyText = 'Нічого не знайдено',
  isLoading = false,
}: SearchableSelectProps) {
  const [query, setQuery] = useState('');
  const visible =
    onQueryChange || query === ''
      ? options
      : options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <Combobox value={value} onChange={onChange} by="value" onClose={() => setQuery('')} immediate>
      <div className="relative">
        <ComboboxInput
          aria-label={label}
          placeholder={placeholder}
          displayValue={(option: SelectOption | null) => option?.label ?? ''}
          onChange={(e) => {
            setQuery(e.target.value);
            onQueryChange?.(e.target.value);
          }}
          className={controlClass(false) + ' pr-16'}
        />
        <div className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2">
          {value && (
            <button
              type="button"
              aria-label={`Очистити: ${label}`}
              className="rounded px-1 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100"
              onClick={() => onChange(null)}
            >
              ✕
            </button>
          )}
          <ComboboxButton aria-label={`Відкрити список: ${label}`} className="px-1 text-gray-500">
            ▾
          </ComboboxButton>
        </div>

        <ComboboxOptions className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg empty:invisible dark:border-gray-700 dark:bg-gray-900">
          {isLoading && <div className="px-3 py-2 text-sm text-gray-500">Завантаження…</div>}
          {!isLoading && visible.length === 0 && (
            <div className="px-3 py-2 text-sm text-gray-500">{emptyText}</div>
          )}
          {visible.map((option) => (
            <ComboboxOption
              key={option.value}
              value={option}
              className="cursor-pointer px-3 py-2 text-sm data-focus:bg-primary-50 data-selected:font-semibold dark:data-focus:bg-gray-800"
            >
              {option.label}
            </ComboboxOption>
          ))}
        </ComboboxOptions>
      </div>
    </Combobox>
  );
}
