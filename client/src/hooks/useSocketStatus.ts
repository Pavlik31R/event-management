import { useSyncExternalStore } from 'react';
import { socket, subscribeStatus } from '@/services/socket';

export type SocketStatus = 'connected' | 'connecting' | 'disconnected';

function subscribe(onChange: () => void) {
  for (const event of ['connect', 'disconnect', 'connect_error']) socket.on(event, onChange);
  const unsubscribe = subscribeStatus(onChange); // connect()/disconnect() не породжують подій Socket.io
  return () => {
    for (const event of ['connect', 'disconnect', 'connect_error']) socket.off(event, onChange);
    unsubscribe();
  };
}

function getSnapshot(): SocketStatus {
  if (socket.connected) return 'connected';
  return socket.active ? 'connecting' : 'disconnected';
}

/** Поточний стан з'єднання (оновлюється при connect / disconnect / connect_error) */
export function useSocketStatus(): SocketStatus {
  return useSyncExternalStore(subscribe, getSnapshot, () => 'disconnected');
}
