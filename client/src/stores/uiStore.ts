import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UiState {
  /** Порядок розділів на панелі керування (ключі — адреси розділів), змінюється перетягуванням */
  sectionOrder: string[];
  setSectionOrder: (order: string[]) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({ sectionOrder: [], setSectionOrder: (sectionOrder) => set({ sectionOrder }) }),
    {
      name: 'ui-storage',
    }
  )
);
