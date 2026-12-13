import { useEffect, useState } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import Input from './Input';

interface SearchInputProps {
  /** Значення, яке зараз застосоване (наприклад, з адреси) */
  value: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  label?: string;
}

/**
 * Поле пошуку з debounce: onSearch викликається після паузи в наборі, а не після кожного символу.
 * Якщо `value` змінилося ззовні (скидання фільтрів, кнопка «Назад»), текст у полі оновлюється;
 * відлуння власного пошуку поле не перезаписує, тому символи, набрані за час затримки, не губляться.
 */
export default function SearchInput({
  value,
  onSearch,
  placeholder = 'Пошук…',
  label = 'Пошук',
}: SearchInputProps) {
  const [text, setText] = useState(value);
  const debounced = useDebounce(text.trim());

  // Коригування стану під час відтворення (рекомендований React шаблон замість ефекту з setState)
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value !== debounced) setText(value); // зовнішня зміна, а не відлуння власного onSearch
  }

  useEffect(() => {
    if (debounced !== value) onSearch(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- реагуємо лише на зміну введеного тексту
  }, [debounced]);

  return (
    <Input
      type="search"
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  );
}
