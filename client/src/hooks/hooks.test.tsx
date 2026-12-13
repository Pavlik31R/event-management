import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDebounce } from './useDebounce';
import { useUrlState } from './useUrlState';

const DEFAULTS = { q: '', sortBy: 'name', page: '1' };
const wrapper =
  (initial: string) =>
  ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initial]}>{children}</MemoryRouter>
  );

describe('useDebounce', () => {
  afterEach(() => vi.useRealTimers());

  it('оновлює значення лише після паузи', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 300), {
      initialProps: { value: 'a' },
    });
    rerender({ value: 'ab' });
    rerender({ value: 'abc' });
    act(() => void vi.advanceTimersByTime(299));
    expect(result.current).toBe('a');
    act(() => void vi.advanceTimersByTime(1));
    expect(result.current).toBe('abc');
  });
});

describe('useUrlState', () => {
  it('читає стан з адреси, а відсутні параметри бере зі стандартних', () => {
    const { result } = renderHook(() => useUrlState(DEFAULTS), {
      wrapper: wrapper('/?q=abc&page=3'),
    });
    expect(result.current.state).toEqual({ q: 'abc', sortBy: 'name', page: '3' });
  });

  it('зміна фільтра скидає сторінку, значення за замовчуванням з адреси прибираються', () => {
    const { result } = renderHook(() => useUrlState(DEFAULTS), { wrapper: wrapper('/?page=3') });
    act(() => result.current.update({ q: 'react' }));
    expect(result.current.state).toEqual({ q: 'react', sortBy: 'name', page: '1' });

    act(() => result.current.update({ page: '2' }));
    expect(result.current.state.page).toBe('2');
    expect(result.current.state.q).toBe('react');

    act(() => result.current.update({ q: '' }));
    expect(result.current.state).toEqual(DEFAULTS);
  });

  it('reset очищає всі параметри', () => {
    const { result } = renderHook(() => useUrlState(DEFAULTS), {
      wrapper: wrapper('/?q=abc&sortBy=city'),
    });
    act(() => result.current.reset());
    expect(result.current.state).toEqual(DEFAULTS);
  });
});
