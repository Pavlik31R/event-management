import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from '@/constants';
import type { RealtimeEnvelope } from '@/types';

/**
 * Єдине з'єднання Socket.io на весь застосунок. Створюється поза React і не підключається автоматично:
 * токен передається в момент connectSocket, а компоненти можуть підписуватися на події будь-коли.
 */
export const socket: Socket = io(SOCKET_URL, { autoConnect: false });

// ---- Кімнати: підрахунок посилань, щоб кілька компонентів могли користуватися однією кімнатою ----
const rooms = new Map<string, number>();

/** Приєднує до кімнати. Повертає функцію виходу (кімната покидається, коли її не потребує жоден компонент) */
export function joinRoom(room: string): () => void {
  const count = rooms.get(room) ?? 0;
  rooms.set(room, count + 1);
  if (count === 0 && socket.connected) void socket.emitWithAck('room:join', room);

  let left = false;
  return () => {
    if (left) return;
    left = true;
    const next = (rooms.get(room) ?? 1) - 1;
    if (next > 0) {
      rooms.set(room, next);
      return;
    }
    rooms.delete(room);
    if (socket.connected) void socket.emitWithAck('room:leave', room);
  };
}

// ---- Відновлення пропущених подій після розриву (лабораторна 3: подія sync) ----
let lastEventId = 0;

/** Окрема подія для обробників «сервер повідомив, що пропущено забагато — перезавантажте дані» */
export const SYNC_RESET = 'sync:reset';

type Listener = (payload: unknown) => void;

function dispatchLocally(name: string, payload: unknown) {
  (socket.listeners(name) as Listener[]).forEach((listener) => listener(payload));
}

interface SyncResponse {
  ok: boolean;
  events: RealtimeEnvelope[];
  truncated: boolean;
  latestEventId: number;
}

/**
 * Після (пере)підключення: повторно входить у кімнати (вони не зберігаються між з'єднаннями), а потім
 * запитує події, пропущені під час розриву, і передає їх тим самим обробникам, що й «живі» події.
 */
export async function restoreAfterConnect() {
  for (const room of rooms.keys()) await socket.emitWithAck('room:join', room);

  const response = (await socket.emitWithAck(
    'sync',
    lastEventId > 0 ? { lastEventId } : {}
  )) as SyncResponse;
  if (!response.ok) return;

  // Перше підключення: лише запам'ятовуємо, з якого місця «слухати»
  if (lastEventId > 0) {
    for (const event of response.events) {
      lastEventId = Math.max(lastEventId, event.id ?? 0);
      dispatchLocally(event.name, event);
    }
    if (response.truncated) dispatchLocally(SYNC_RESET, null);
  }
  lastEventId = Math.max(lastEventId, response.latestEventId);
}

socket.on('connect', () => {
  void restoreAfterConnect().catch((error: unknown) =>
    console.error('Не вдалося відновити події:', error)
  );
});

// Запам'ятовуємо id останньої отриманої події
socket.onAny((_name: string, data: unknown) => {
  const id = (data as Partial<RealtimeEnvelope> | null)?.id;
  if (typeof id === 'number' && (data as Partial<RealtimeEnvelope>).rooms) {
    lastEventId = Math.max(lastEventId, id);
  }
});

// Socket.io не надсилає жодної події в момент виклику connect()/disconnect() (лише після встановлення з'єднання
// чи помилки), тому стан «підключення» інтерфейс дізнається з цього власного сповіщення
const statusListeners = new Set<() => void>();
const notifyStatus = () => statusListeners.forEach((listener) => listener());

export function subscribeStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

export function connectSocket(token: string) {
  if (socket.active) socket.disconnect(); // токен змінився: перепідключаємося з новим
  socket.auth = { token }; // сервер перевіряє його в io.use(...) (лабораторна 3)
  socket.connect();
  notifyStatus();
}

export function disconnectSocket() {
  socket.disconnect();
  notifyStatus();
}

/** Забуває стан сесії (після виходу з акаунта): наступний користувач не має успадкувати чужий lastEventId */
export function resetRealtimeState() {
  lastEventId = 0;
}

export const getLastEventId = () => lastEventId;
