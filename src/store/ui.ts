import { create } from 'zustand'
/** Semana que se está a ver (0 = esta, 1 = a próxima, −1 = a anterior) */
export const useUi = create<{ weekOffset: number; setWeekOffset: (n: number) => void }>((set) => ({
  weekOffset: 0,
  setWeekOffset: (n) => set({ weekOffset: Math.max(-8, Math.min(8, n)) }),
}))
