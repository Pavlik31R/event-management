import { create } from 'zustand';

interface PresenceState {
  /** Ідентифікатори користувачів, які зараз онлайн (за даними сервера) */
  online: ReadonlySet<number>;
  /** Чи є актуальні дані: при розриві з'єднання статус невідомий */
  isKnown: boolean;
  setOnline: (userIds: number[]) => void;
  update: (userId: number, isOnline: boolean) => void;
  reset: () => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  online: new Set(),
  isKnown: false,
  setOnline: (userIds) => set({ online: new Set(userIds), isKnown: true }),
  update: (userId, isOnline) =>
    set((state) => {
      const next = new Set(state.online);
      if (isOnline) next.add(userId);
      else next.delete(userId);
      return { online: next };
    }),
  reset: () => set({ online: new Set(), isKnown: false }),
}));

export const selectOnlineCount = (state: PresenceState) => state.online.size;
