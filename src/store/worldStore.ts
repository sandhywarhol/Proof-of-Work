import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { IndustryTrend, WorldNews, GlobalEvent } from '@/types/world';
import worldNewsTemplates from '@/data/world-news.json';

export interface WorldStore {
  currentWeek: number;
  industryTrends: IndustryTrend[];
  newsFeed: WorldNews[];
  activeGlobalEvents: GlobalEvent[];

  // Actions
  advanceWeek: () => void;
  generateDailyNews: (day: number) => void;
  addGlobalEvent: (event: GlobalEvent) => void;
  removeGlobalEvent: (eventId: string) => void;
  resetWorld: () => void;
}

// Trend pool to regenerate from when trends expire
const TREND_POOL: Omit<IndustryTrend, 'id' | 'daysActive'>[] = [
  { industry: 'AI', state: 'Growing', type: 'Macro', durationDays: 30, modifiers: { fundingMultiplier: 1.5, assetPriceImpact: 0.1 } },
  { industry: 'Web3', state: 'Booming', type: 'Macro', durationDays: 21, modifiers: { assetPriceImpact: 0.15, opportunityRate: 1.3 } },
  { industry: 'Web3', state: 'Declining', type: 'Macro', durationDays: 14, modifiers: { assetPriceImpact: -0.1, jobDemand: 0.8 } },
  { industry: 'Creator Economy', state: 'Emerging', type: 'Micro', durationDays: 14, modifiers: { opportunityRate: 1.2 } },
  { industry: 'DeFi', state: 'Growing', type: 'Micro', durationDays: 21, modifiers: { fundingMultiplier: 1.3, assetPriceImpact: 0.08 } },
  { industry: 'NFT', state: 'Declining', type: 'Micro', durationDays: 14, modifiers: { assetPriceImpact: -0.05 } },
  { industry: 'AI', state: 'Stable', type: 'Macro', durationDays: 28, modifiers: {} },
  { industry: 'Startups', state: 'Emerging', type: 'Micro', durationDays: 21, modifiers: { fundingMultiplier: 1.2, opportunityRate: 1.1 } },
];

const initialTrends: IndustryTrend[] = [
  { id: 'ai_1', industry: 'AI', state: 'Growing', type: 'Macro', durationDays: 30, daysActive: 0, modifiers: { fundingMultiplier: 1.5, assetPriceImpact: 0.1 } },
  { id: 'web3_1', industry: 'Web3', state: 'Stable', type: 'Macro', durationDays: 30, daysActive: 0, modifiers: {} },
  { id: 'creator_1', industry: 'Creator Economy', state: 'Emerging', type: 'Micro', durationDays: 14, daysActive: 0, modifiers: { opportunityRate: 1.2 } },
];

export const useWorldStore = create<WorldStore>()(
  persist(
    (set) => ({
      currentWeek: 1,
      industryTrends: initialTrends,
      // Pre-seed with first news item so Day 1 morning brief always has content
      newsFeed: [{ ...(worldNewsTemplates[0] as unknown as WorldNews), day: 1 }],
      activeGlobalEvents: [],

      advanceWeek: () => set((state) => {
        const newTrends = state.industryTrends.map(t => ({
          ...t,
          daysActive: t.daysActive + 7
        }));

        const activeTrends = newTrends.filter(t => t.daysActive < t.durationDays);

        // Fix: regenerate trends if pool is running low (keep at least 2 active)
        const regenerated = [...activeTrends];
        while (regenerated.length < 2) {
          const pool = TREND_POOL;
          const pick = pool[Math.floor(Math.random() * pool.length)];
          regenerated.push({
            ...pick,
            id: `trend_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            daysActive: 0
          });
        }

        // Decrement daysRemaining on active global events, remove expired
        const updatedEvents = state.activeGlobalEvents
          .map(e => ({ ...e, daysRemaining: (e.daysRemaining ?? 7) - 7 }))
          .filter(e => e.daysRemaining > 0);

        return {
          currentWeek: state.currentWeek + 1,
          industryTrends: regenerated,
          activeGlobalEvents: updatedEvents,
        };
      }),

      generateDailyNews: (day: number) => set((state) => {
        const templates = worldNewsTemplates as unknown as WorldNews[];
        if (templates.length === 0) return state;

        if (Math.random() > 0.4) return state;

        const template = templates[Math.floor(Math.random() * templates.length)];
        const newNews: WorldNews = {
          ...template,
          id: `${template.id}_d${day}`,
          day
        };

        return {
          newsFeed: [newNews, ...state.newsFeed].slice(0, 50)
        };
      }),

      addGlobalEvent: (event) => set((state) => ({
        activeGlobalEvents: [...state.activeGlobalEvents, event]
      })),

      removeGlobalEvent: (eventId) => set((state) => ({
        activeGlobalEvents: state.activeGlobalEvents.filter(e => e.id !== eventId)
      })),

      resetWorld: () => set({
        currentWeek: 1,
        industryTrends: initialTrends,
        newsFeed: [{ ...(worldNewsTemplates[0] as unknown as WorldNews), day: 1 }],
        activeGlobalEvents: [],
      }),
    }),
    { name: 'world-storage' }
  )
);
