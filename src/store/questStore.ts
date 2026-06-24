import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DailyQuest, QuestTemplate } from '@/types/quest';
import questsData from '@/data/quests.json';

interface QuestState {
  dailyQuests: DailyQuest[];
  isMorningBriefOpen: boolean;

  // Actions
  generateDailyQuests: () => void;
  completeQuest: (questId: string) => void;
  completeQuestByCategory: (category: import('@/types/quest').QuestCategory) => void;
  claimQuestReward: (questId: string) => void;
  openMorningBrief: () => void;
  closeMorningBrief: () => void;
  resetQuests: () => void;
}

export const useQuestStore = create<QuestState>()(
  persist(
    (set, get) => ({
      dailyQuests: [],
      isMorningBriefOpen: false,
      
      generateDailyQuests: () => {
        const allTemplates = questsData as QuestTemplate[];
        // Randomly pick 3 quests for the day
        const shuffled = [...allTemplates].sort(() => 0.5 - Math.random());
        const selected = shuffled.slice(0, 3);
        
        const newQuests: DailyQuest[] = selected.map(tpl => ({
          id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          templateId: tpl.id,
          title: tpl.title,
          category: tpl.category,
          reward: tpl.reward,
          progress: 0,
          target: 1,
          isCompleted: false,
          isClaimed: false
        }));
        
        set({ dailyQuests: newQuests });
      },
      
      completeQuest: (questId) => {
        set((state) => ({
          dailyQuests: state.dailyQuests.map(q =>
            q.id === questId && !q.isCompleted ? { ...q, progress: q.target, isCompleted: true } : q
          )
        }));
      },

      completeQuestByCategory: (category) => {
        set((state) => {
          const target = state.dailyQuests.find(q => q.category === category && !q.isCompleted);
          if (!target) return state;
          return {
            dailyQuests: state.dailyQuests.map(q =>
              q.id === target.id ? { ...q, progress: q.target, isCompleted: true } : q
            )
          };
        });
      },
      
      claimQuestReward: (questId) => {
        set((state) => ({
          dailyQuests: state.dailyQuests.map(q => 
            q.id === questId && q.isCompleted && !q.isClaimed ? { ...q, isClaimed: true } : q
          )
        }));
      },

      openMorningBrief: () => set({ isMorningBriefOpen: true }),
      closeMorningBrief: () => set({ isMorningBriefOpen: false }),
      resetQuests: () => set({ dailyQuests: [], isMorningBriefOpen: false }),
    }),
    {
      name: 'quest-storage',
    }
  )
);
