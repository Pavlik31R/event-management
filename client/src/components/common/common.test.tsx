import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import Breadcrumbs from './Breadcrumbs';
import ConfirmDialog from './ConfirmDialog';
import DataGrid from './DataGrid';
import DataList from './DataList';
import DataTable, { type Column } from './DataTable';
import FormField from './FormField';
import Input from './Input';
import Pagination from './Pagination';
import SearchInput from './SearchInput';
import { CardGridSkeleton, TableSkeleton } from './Skeleton';

interface Row {
  id: number;
  name: string;
}
const columns: Column<Row>[] = [
  { key: 'id', header: 'ID', render: (r) => r.id },
  { key: 'name', header: 'Назва', sortKey: 'name', render: (r) => r.name },
];

describe('DataTable', () => {
  it('показує рядки, позначає активне сортування і викликає onSortChange', async () => {
    const onSortChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={[
          { id: 1, name: 'Alpha' },
          { id: 2, name: 'Beta' },
        ]}
        getRowId={(r) => r.id}
        sort={{ sortBy: 'name', order: 'asc' }}
        onSortChange={onSortChange}
      />
    );
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Назва/ })).toHaveAttribute(
      'aria-sort',
      'ascending'
    );
    expect(screen.getByRole('columnheader', { name: 'ID' })).not.toHaveAttribute('aria-sort');

    await userEvent.click(screen.getByRole('button', { name: /Назва/ }));
    expect(onSortChange).toHaveBeenCalledWith({ sortBy: 'name', order: 'desc' }); // повторний клік змінює напрямок
  });

  it('клік по іншому стовпцю починає з порядку asc', async () => {
    const onSortChange = vi.fn();
    const cols: Column<Row>[] = [
      { key: 'id', header: 'Номер', sortKey: 'id', render: (r) => r.id },
      ...columns,
    ];
    render(
      <DataTable
        columns={cols}
        rows={[]}
        getRowId={(r) => r.id}
        sort={{ sortBy: 'name', order: 'desc' }}
        onSortChange={onSortChange}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: /Номер/ }));
    expect(onSortChange).toHaveBeenCalledWith({ sortBy: 'id', order: 'asc' });
  });

  it('порожній список показує повідомлення', () => {
    render(
      <DataTable columns={columns} rows={[]} getRowId={(r) => r.id} emptyMessage="Нічого немає" />
    );
    expect(screen.getByText('Нічого немає')).toBeInTheDocument();
  });
});

describe('DataGrid та DataList', () => {
  const items = [
    { id: 1, name: 'One' },
    { id: 2, name: 'Two' },
  ];
  it('відображають елементи через renderItem і порожній стан', () => {
    const { rerender } = render(
      <DataGrid items={items} getId={(i) => i.id} renderItem={(i) => <b>{i.name}</b>} />
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    rerender(<DataList items={items} getId={(i) => i.id} renderItem={(i) => <b>{i.name}</b>} />);
    expect(screen.getByText('Two')).toBeInTheDocument();
    rerender(
      <DataList
        items={[]}
        getId={(i: Row) => i.id}
        renderItem={() => null}
        emptyMessage="Порожньо"
      />
    );
    expect(screen.getByText('Порожньо')).toBeInTheDocument();
  });
});

describe('Pagination', () => {
  it('не відображається, якщо сторінка одна', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onPageChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('навігація: Назад, Далі, номер сторінки; крайні кнопки вимкнені', async () => {
    const onPageChange = vi.fn();
    const { rerender } = render(<Pagination page={1} totalPages={5} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Назад' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Сторінка 1' })).toHaveAttribute(
      'aria-current',
      'page'
    );

    await userEvent.click(screen.getByRole('button', { name: 'Далі' }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    await userEvent.click(screen.getByRole('button', { name: 'Сторінка 3' }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);

    rerender(<Pagination page={5} totalPages={5} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Далі' })).toBeDisabled();
  });
});

describe('ConfirmDialog', () => {
  const setup = (open = true) => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open={open}
        title="Видалити?"
        message="Дію не можна скасувати"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    return { onConfirm, onCancel };
  };

  it('закритий діалог нічого не рендерить', () => {
    setup(false);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('відкритий діалог має доступні назву й опис, у фокусі безпечна кнопка', async () => {
    setup();
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveAccessibleName('Видалити?');
    expect(dialog).toHaveAccessibleDescription('Дію не можна скасувати');
    // Headless UI переносить фокус після монтування, тому чекаємо
    await waitFor(() => expect(screen.getByRole('button', { name: 'Скасувати' })).toHaveFocus());
  });

  it('підтвердження, скасування кнопкою та клавішею Escape', async () => {
    const { onConfirm, onCancel } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Видалити' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Скасувати' }));
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});

describe('Breadcrumbs, FormField, Skeleton', () => {
  it('Breadcrumbs: посилання для попередніх кроків і aria-current для поточної сторінки', () => {
    render(
      <MemoryRouter>
        <Breadcrumbs
          items={[
            { label: 'Панель', to: '/dashboard' },
            { label: 'Події', to: '/events' },
            { label: 'Meetup' },
          ]}
        />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Панель' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByText('Meetup')).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('link', { name: 'Meetup' })).not.toBeInTheDocument();
  });

  it('FormField зв’язує підпис і поле та передає помилку', () => {
    render(
      <FormField label="Email" error="Невірний email">
        <Input />
      </FormField>
    );
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Невірний email');
  });

  it('Skeleton має роль status і позначку завантаження', () => {
    render(
      <>
        <TableSkeleton rows={2} />
        <CardGridSkeleton count={2} />
      </>
    );
    expect(screen.getAllByRole('status')).toHaveLength(2);
  });
});

describe('SearchInput', () => {
  it('викликає onSearch один раз після паузи в наборі, а не після кожного символу', async () => {
    const onSearch = vi.fn();
    render(<SearchInput value="" onSearch={onSearch} label="Пошук" />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Пошук' }), 'react');
    expect(onSearch).not.toHaveBeenCalled();
    await waitFor(() => expect(onSearch).toHaveBeenCalledWith('react'));
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('зовнішня зміна value оновлює поле, а відлуння власного пошуку набрані символи не затирає', async () => {
    const onSearch = vi.fn();
    const { rerender } = render(<SearchInput value="" onSearch={onSearch} label="Пошук" />);
    const input = screen.getByRole('searchbox', { name: 'Пошук' });

    await userEvent.type(input, 'abc');
    await waitFor(() => expect(onSearch).toHaveBeenCalledWith('abc'));
    await userEvent.type(input, 'd'); // користувач дописав, поки адреса ще не оновилась
    rerender(<SearchInput value="abc" onSearch={onSearch} label="Пошук" />); // відлуння
    expect(input).toHaveValue('abcd');

    rerender(<SearchInput value="" onSearch={onSearch} label="Пошук" />); // скидання ззовні
    expect(input).toHaveValue('');
  });
});
