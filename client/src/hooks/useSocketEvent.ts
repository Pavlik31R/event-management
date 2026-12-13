import { useEffect, useEffectEvent } from 'react';
import { socket } from '@/services/socket';

/**
 * Підписка на подію Socket.io на час життя компонента. Знімається саме цей обробник (за посиланням),
 * тому підписки інших компонентів на ту саму подію не зачіпаються (socket.off(event) без обробника
 * видалив би їх усі). useEffectEvent дає завжди актуальний обробник без повторних підписок.
 */
export function useSocketEvent<T = unknown>(event: string, handler: (payload: T) => void) {
  const onEvent = useEffectEvent(handler);

  useEffect(() => {
    const listener = (payload: T) => onEvent(payload);
    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [event]);
}
