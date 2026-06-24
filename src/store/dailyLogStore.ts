import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DayLogEntry {
  day: number;
  // Stat deltas
  moneyDelta: number;
  stressDelta: number;
  energyDelta: number;
  // Human-readable events ordered by category
  events: LogEvent[];
}

export interface LogEvent {
  category: 'money' | 'project' | 'npc' | 'company' | 'personal';
  icon: string;
  text: string;
}

interface DailyLogState {
  entries: DayLogEntry[];   // last 7 days kept
  showSummary: boolean;

  pushEntry: (entry: DayLogEntry) => void;
  dismissSummary: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useDailyLogStore = create<DailyLogState>()(
  persist(
    (set) => ({
      entries: [],
      showSummary: false,

      pushEntry: (entry) =>
        set((state) => ({
          entries: [...state.entries, entry].slice(-7),
          showSummary: true,
        })),

      dismissSummary: () => set({ showSummary: false }),
    }),
    {
      name: 'daily-log-storage',
      // Only persist entries — showSummary is transient UI state
      partialize: (state) => ({ entries: state.entries }),
    }
  )
);
