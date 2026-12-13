import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePresenceStore } from '@/stores/presenceStore';
import ConfirmDialog from './ConfirmDialog';
import OnlineIndicator from './OnlineIndicator';
import SearchableSelect from './SearchableSelect';
import SortableList from './SortableList';
import Tabs, { type TabItem } from './Tabs';

describe('ConfirmDialog', () => {
  function setup(over: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Видалення події"
        message="Цю дію не можна скасувати."
        onConfirm={onConfirm}
        onCancel={onCancel}
        {...over}
      />
    );
    return { onConfirm, onCancel, user: userEvent.setup() };
  }

  it('відкривається як alertdialog із заголовком і поясненням', async () => {
    setup();
    const dialog = await screen.findByRole('alertdialog', { name: 'Видалення події' });
    expect(within(dialog).getByText('Цю дію не можна скасувати.')).toBeInTheDocument();
  });

  it('закритий діалог нічого не відображає', () => {
    setup({ open: false });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('«Видалити» підтверджує дію, «Скасувати» відхиляє', async () => {
    const { onConfirm, onCancel, user } = setup();
    await user.click(await screen.findByRole('button', { name: 'Видалити' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Скасувати' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('клавіша Escape закриває діалог без підтвердження', async () => {
    const { onConfirm, onCancel, user } = setup();
    await screen.findByRole('alertdialog');
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('під час виконання дії кнопка «Скасувати» заблокована', async () => {
    setup({ isLoading: true });
    expect(await screen.findByRole('button', { name: 'Скасувати' })).toBeDisabled();
  });
});

describe('Tabs', () => {
  const tabs: TabItem[] = [
    { key: 'a', label: 'Огляд', content: <p>Вміст огляду</p> },
    { key: 'b', label: 'Графіки', content: <p>Вміст графіків</p> },
    { key: 'c', label: 'Розділи', content: <p>Вміст розділів</p> },
  ];

  it('показує першу вкладку; клік перемикає; вміст неактивних вкладок не монтується', async () => {
    const user = userEvent.setup();
    render(<Tabs tabs={tabs} />);
    expect(await screen.findByRole('tab', { name: 'Огляд' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('Вміст огляду')).toBeInTheDocument();
    expect(screen.queryByText('Вміст графіків')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Графіки' }));
    expect(await screen.findByText('Вміст графіків')).toBeInTheDocument();
    expect(screen.queryByText('Вміст огляду')).not.toBeInTheDocument();
  });

  it('стрілка вправо переходить до наступної вкладки', async () => {
    const user = userEvent.setup();
    render(<Tabs tabs={tabs} />);
    await user.click(await screen.findByRole('tab', { name: 'Огляд' }));
    await user.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Графіки' })).toHaveAttribute('aria-selected', 'true')
    );
  });

  it('керований режим: selectedKey визначає вкладку, onChange повертає ключ', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Tabs tabs={tabs} selectedKey="b" onChange={onChange} />);
    expect(await screen.findByText('Вміст графіків')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Розділи' }));
    expect(onChange).toHaveBeenCalledWith('c');
  });
});

describe('SearchableSelect', () => {
  const options = [
    { value: 1, label: 'Київ' },
    { value: 2, label: 'Луцьк' },
    { value: 3, label: 'Львів' },
  ];

  it('пошук відфільтровує варіанти, вибір повертає обраний варіант', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchableSelect label="Локація" options={options} value={null} onChange={onChange} />);

    const input = screen.getByRole('combobox', { name: 'Локація' });
    await user.click(input);
    expect(await screen.findAllByRole('option')).toHaveLength(3);

    await user.type(input, 'л');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Луцьк', 'Львів']);

    await user.click(screen.getByRole('option', { name: 'Луцьк' }));
    expect(onChange.mock.calls[0]?.[0]).toEqual({ value: 2, label: 'Луцьк' });
  });

  it('показує підказку, якщо нічого не знайдено', async () => {
    const user = userEvent.setup();
    render(<SearchableSelect label="Локація" options={options} value={null} onChange={vi.fn()} />);
    await user.type(screen.getByRole('combobox', { name: 'Локація' }), 'яяя');
    expect(await screen.findByText('Нічого не знайдено')).toBeInTheDocument();
  });

  it('із onQueryChange пошук виконує сервер: запит передається, варіанти локально не фільтруються', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    render(
      <SearchableSelect
        label="Локація"
        options={[options[0]!]}
        value={null}
        onChange={vi.fn()}
        onQueryChange={onQueryChange}
      />
    );
    await user.type(screen.getByRole('combobox', { name: 'Локація' }), 'лу');
    expect(onQueryChange).toHaveBeenLastCalledWith('лу');
    expect(screen.getByRole('option', { name: 'Київ' })).toBeInTheDocument();
  });
});

describe('OnlineIndicator', () => {
  beforeEach(() => usePresenceStore.getState().reset());

  it('показує статус користувача зі сховища присутності', () => {
    render(<OnlineIndicator userId={1} showLabel />);
    expect(screen.getByText('Статус невідомий')).toBeInTheDocument(); // немає з’єднання

    act(() => usePresenceStore.getState().setOnline([1]));
    expect(screen.getByText('Онлайн')).toBeInTheDocument();

    act(() => usePresenceStore.getState().update(1, false));
    expect(screen.getByText('Офлайн')).toBeInTheDocument();
  });

  it('без showLabel підпис доступний лише скрінрідерам', () => {
    act(() => usePresenceStore.getState().setOnline([1]));
    render(<OnlineIndicator userId={1} />);
    expect(screen.getByText('Онлайн')).toHaveClass('sr-only');
  });
});

describe('SortableList', () => {
  it('відображає елементи в заданому порядку, кожен має ручку перетягування', () => {
    const items = [
      { id: 'a', name: 'Перший' },
      { id: 'b', name: 'Другий' },
    ];
    render(
      <SortableList
        items={items}
        getId={(item) => item.id}
        getLabel={(item) => item.name}
        onReorder={vi.fn()}
        renderItem={(item, handle) => (
          <button aria-label={`Перетягнути: ${item.name}`} {...handle}>
            ⠿
          </button>
        )}
      />
    );
    const handles = screen.getAllByRole('button');
    expect(handles.map((h) => h.getAttribute('aria-label'))).toEqual([
      'Перетягнути: Перший',
      'Перетягнути: Другий',
    ]);
  });
});
