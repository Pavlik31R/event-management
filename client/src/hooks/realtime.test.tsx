import type { ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { showNotificationToast } from '@/components/notifications/notify';
import { createQueryClient } from '@/queryClient';
import { usePresenceStore } from '@/stores/presenceStore';
import { useNotificationsRealtime } from './useNotificationsRealtime';
import { usePresence } from './usePresence';
import { useRealtimeSync } from './useRealtimeSync';
import { useSocketEvent } from './useSocketEvent';

// Справжній сокет підміняємо мінімальним емітером подій: мережа в модульних тестах не потрібна
const fake = vi.hoisted(() => {
  type Handler = (payload?: unknown) => void;
  const handlers = new Map<string, Set<Handler>>();
  return {
    handlers,
    emit(event: string, payload?: unknown) {
      handlers.get(event)?.forEach((handler) => handler(payload));
    },
    count: (event: string) => handlers.get(event)?.size ?? 0,
    socket: {
      connected: true,
      on(event: string, handler: Handler) {
        handlers.set(event, (handlers.get(event) ?? new Set()).add(handler));
      },
      off(event: string, handler: Handler) {
        handlers.get(event)?.delete(handler);
      },
      emitWithAck: vi.fn(),
    },
  };
});

vi.mock('@/services/socket', () => ({
  socket: fake.socket,
  SYNC_RESET: 'sync:reset',
  joinRoom: vi.fn(() => () => {}),
  subscribeStatus: vi.fn(() => () => {}),
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  resetRealtimeState: vi.fn(),
}));

vi.mock('@/components/notifications/notify', () => ({
  showNotificationToast: vi.fn(),
  TYPE_ICONS: {},
}));

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

beforeEach(() => {
  fake.handlers.clear();
  fake.socket.connected = true;
  fake.socket.emitWithAck.mockReset();
  vi.mocked(showNotificationToast).mockClear();
  usePresenceStore.getState().reset();
  queryClient = createQueryClient();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useSocketEvent', () => {
  it('підписується на подію, а при розмонтуванні знімає лише власний обробник', () => {
    const first = vi.fn();
    const second = vi.fn();
    const firstHook = renderHook(() => useSocketEvent('ping', first));
    renderHook(() => useSocketEvent('ping', second));
    expect(fake.count('ping')).toBe(2);

    act(() => fake.emit('ping', 1));
    expect(first).toHaveBeenCalledWith(1);
    expect(second).toHaveBeenCalledWith(1);

    firstHook.unmount();
    expect(fake.count('ping')).toBe(1); // підписка іншого компонента не зачеплена

    act(() => fake.emit('ping', 2));
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
  });

  it('використовує актуальний обробник без повторної підписки', () => {
    const calls: string[] = [];
    const { rerender } = renderHook(({ label }) => useSocketEvent('ping', () => calls.push(label)), {
      initialProps: { label: 'старий' },
    });
    rerender({ label: 'новий' });
    expect(fake.count('ping')).toBe(1);

    act(() => fake.emit('ping'));
    expect(calls).toEqual(['новий']);
  });
});

describe('useRealtimeSync', () => {
  it('події сервера скидають відповідні запити одним пакетом без повторів', () => {
    vi.useFakeTimers();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    renderHook(() => useRealtimeSync(), { wrapper });

    act(() => {
      fake.emit('event:created');
      fake.emit('event:updated');
      fake.emit('ticket:created');
    });
    expect(invalidate).not.toHaveBeenCalled(); // пакет ще збирається

    act(() => {
      vi.advanceTimersByTime(150);
    });
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toHaveLength(3); // events, stats, tickets — кожен ключ один раз
    expect(keys).toEqual(expect.arrayContaining([['events'], ['stats'], ['tickets']]));
  });

  it('sync:reset (пропущено забагато подій) перезавантажує все', () => {
    vi.useFakeTimers();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    renderHook(() => useRealtimeSync(), { wrapper });

    act(() => {
      fake.emit('sync:reset');
      vi.advanceTimersByTime(150);
    });
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([
        ['events'],
        ['tickets'],
        ['locations'],
        ['tags'],
        ['stats'],
        ['notifications'],
      ])
    );
  });

  it('при розмонтуванні знімає всі власні обробники', () => {
    const { unmount } = renderHook(() => useRealtimeSync(), { wrapper });
    expect(fake.count('event:created')).toBe(1);
    expect(fake.count('tag:deleted')).toBe(1);

    unmount();
    expect(fake.count('event:created')).toBe(0);
    expect(fake.count('tag:deleted')).toBe(0);
    expect(fake.count('sync:reset')).toBe(0);
  });
});

describe('usePresence', () => {
  it('завантажує список онлайн і оновлює його подіями presence:update', async () => {
    fake.socket.emitWithAck.mockResolvedValue({ ok: true, online: [1, 2] });
    renderHook(() => usePresence());

    await waitFor(() => expect(usePresenceStore.getState().isKnown).toBe(true));
    expect([...usePresenceStore.getState().online]).toEqual([1, 2]);

    act(() => fake.emit('presence:update', { userId: 3, online: true }));
    act(() => fake.emit('presence:update', { userId: 1, online: false }));
    expect([...usePresenceStore.getState().online].sort((a, b) => a - b)).toEqual([2, 3]);
  });

  it('при розриві з’єднання статус стає невідомим', async () => {
    fake.socket.emitWithAck.mockResolvedValue({ ok: true, online: [1] });
    renderHook(() => usePresence());
    await waitFor(() => expect(usePresenceStore.getState().isKnown).toBe(true));

    act(() => fake.emit('disconnect'));
    expect(usePresenceStore.getState().isKnown).toBe(false);
    expect(usePresenceStore.getState().online.size).toBe(0);
  });
});

describe('useNotificationsRealtime', () => {
  const notification = {
    id: 1,
    userId: 2,
    type: 'TICKET',
    priority: 'NORMAL',
    title: 'Нова реєстрація',
    body: 'Іван записався на подію',
    data: { eventId: 5 },
    readAt: null,
    createdAt: '2026-11-01T10:00:00.000Z',
  };

  it('сповіщення від сервера показує спливаюче повідомлення й перезавантажує список', () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    renderHook(() => useNotificationsRealtime(), { wrapper });

    act(() => fake.emit('notification', notification));
    expect(showNotificationToast).toHaveBeenCalledWith(notification);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['notifications'] });
  });

  it('після (пере)підключення список перезавантажується: так відновлюються пропущені сповіщення', () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    renderHook(() => useNotificationsRealtime(), { wrapper });

    act(() => fake.emit('connect'));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['notifications'] });
    expect(showNotificationToast).not.toHaveBeenCalled();
  });
});
