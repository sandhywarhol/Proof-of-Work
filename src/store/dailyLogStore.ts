import { create } from 'zustand';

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

export const useDailyLogStore = create<DailyLogState>()((set) => ({
  entries: [],
  showSummary: false,

  pushEntry: (entry) =>
    set((state) => ({
      entries: [...state.entries, entry].slice(-7),
      showSummary: true,
    })),

  dismissSummary: () => set({ showSummary: false }),
}));
