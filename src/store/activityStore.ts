import { create } from 'zustand';

export type MiniGameType = 'trading' | 'inbox_zero' | 'block_validator' | 'quiz' | 'word_scramble' | 'task_sort' | 'memory_match' | 'tap_challenge' | 'blackjack' | 'midnight_mischief' | 'block_drop' | 'mini_golf' | 'bowling' | 'speed_pitch' | 'game_2048';

interface ActivityStore {
  showActivityPanel: boolean;
  activeMiniGame: MiniGameType | null;
  openActivityPanel: () => void;
  closeActivityPanel: () => void;
  launchMiniGame: (type: MiniGameType) => void;
  closeMiniGame: () => void;
}

export const useActivityStore = create<ActivityStore>((set) => ({
  showActivityPanel: false,
  activeMiniGame: null,
  openActivityPanel: () => set({ showActivityPanel: true }),
  closeActivityPanel: () => set({ showActivityPanel: false }),
  launchMiniGame: (type) => set({ showActivityPanel: false, activeMiniGame: type }),
  closeMiniGame: () => set({ activeMiniGame: null }),
}));
