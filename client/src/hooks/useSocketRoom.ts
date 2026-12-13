import { useEffect } from 'react';
import { joinRoom } from '@/services/socket';

/** Перебування в кімнаті Socket.io, поки компонент змонтовано (повторний вхід після reconnect виконує сервіс) */
export function useSocketRoom(room: string | null) {
  useEffect(() => {
    if (!room) return;
    return joinRoom(room);
  }, [room]);
}
