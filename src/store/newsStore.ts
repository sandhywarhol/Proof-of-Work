import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  WorldNews, NewsEffect, ActiveNewsEffect, NewsEffectBundle, EMPTY_EFFECT_BUNDLE
} from '@/types/world';
import { useWorldStore } from './worldStore';

interface NewsStoreState {
  // News the admin has posted (persisted separately from auto-generated worldStore news)
  adminNews: WorldNews[];
  // Currently active or pending-activation effects from all news (admin + world events)
  activeEffects: ActiveNewsEffect[];

  // Admin panel: create & publish a news post
  postAdminNews: (
    partial: Omit<WorldNews, 'id' | 'day'>,
    currentDay: number
  ) => void;

  // Admin panel: retract a news item and its effects
  deleteAdminNews: (newsId: string) => void;
  resetNews: () => void;

  // Called by playerStore.advanceDay() — activates delayed effects and removes expired ones
  tickNewsEffects: (currentDay: number) => void;

  // Returns aggregated effect bundle for all currently active effects.
  // Only includes effects where activeSince <= currentDay < activeUntil.
  getEffectBundle: (currentDay: number) => NewsEffectBundle;
}

function buildEffectsForNews(news: WorldNews, currentDay: number): ActiveNewsEffect[] {
  if (!news.effects || news.effects.length === 0) return [];
  const delay = news.effectDelayDays ?? 1;
  const duration = news.effectDurationDays ?? 3;
  return news.effects.map((effect: NewsEffect) => ({
    newsId: news.id,
    newsHeadline: news.headline.id,
    effect,
    activeSince: currentDay + delay,
    activeUntil: currentDay + delay + duration,
  }));
}

export const useNewsStore = create<NewsStoreState>()(
  persist(
    (set, get) => ({
      adminNews: [],
      activeEffects: [],

      postAdminNews: (partial, currentDay) => {
        const news: WorldNews = {
          ...partial,
          id: `admin_${Date.now()}`,
          day: currentDay,
          isAdminPost: true,
        };

        const newActiveEffects = buildEffectsForNews(news, currentDay);

        set((state) => ({
          adminNews: [news, ...state.adminNews],
          activeEffects: [...state.activeEffects, ...newActiveEffects],
        }));

        // Mirror into worldStore newsFeed so in-game UI sees it
        useWorldStore.setState((ws) => ({
          newsFeed: [news, ...ws.newsFeed].slice(0, 50),
        }));
      },

      deleteAdminNews: (newsId) => {
        set((state) => ({
          adminNews: state.adminNews.filter((n) => n.id !== newsId),
          activeEffects: state.activeEffects.filter((e) => e.newsId !== newsId),
        }));
        // Remove from worldStore feed too
        useWorldStore.setState((ws) => ({
          newsFeed: ws.newsFeed.filter((n) => n.id !== newsId),
        }));
      },

      resetNews: () => set({ adminNews: [], activeEffects: [] }),

      tickNewsEffects: (currentDay) => {
        // Remove effects that have fully expired
        set((state) => ({
          activeEffects: state.activeEffects.filter((e) => e.activeUntil > currentDay),
        }));
      },

      getEffectBundle: (currentDay) => {
        const { activeEffects } = get();
        // Only effects that have started and not yet expired
        const live = activeEffects.filter(
          (e) => e.activeSince <= currentDay && e.activeUntil > currentDay
        );

        const bundle: NewsEffectBundle = {
          ...EMPTY_EFFECT_BUNDLE,
          npcMoodShifts: [],
          spawnOpportunityIds: [],
          skillXpMultipliers: {},
          marketPriceOverrides: {},
        };

        for (const ae of live) {
          const e = ae.effect;
          switch (e.type) {
            case 'projectSuccessRate':
              bundle.projectSuccessMultiplier *= e.value;
              break;
            case 'projectRevenue':
              bundle.projectRevenueMultiplier *= e.value;
              break;
            case 'fundingChance':
              bundle.fundingChanceMultiplier *= e.value;
              break;
            case 'livingCostMultiplier':
              bundle.livingCostMultiplier *= e.value;
              break;
            case 'hiringPool':
              bundle.hiringPoolMultiplier *= e.value;
              break;
            case 'salaryExpectation':
              bundle.salaryExpectationMultiplier *= e.value;
              break;
            case 'playerMorale':
              bundle.dailyPlayerMorale += e.value;
              break;
            case 'npcMoodShift':
              if (e.targetId)
                bundle.npcMoodShifts.push({
                  traitFilter: e.targetId,
                  targetMood: e.targetSector ?? 'stressed',
                });
              break;
            case 'spawnOpportunity':
              if (e.targetId) bundle.spawnOpportunityIds.push(e.targetId);
              break;
            case 'skillXpMultiplier':
              if (e.targetId)
                bundle.skillXpMultipliers[e.targetId] =
                  (bundle.skillXpMultipliers[e.targetId] ?? 1) * e.value;
              break;
            case 'marketPrice':
              if (e.targetId)
                bundle.marketPriceOverrides[e.targetId] =
                  (bundle.marketPriceOverrides[e.targetId] ?? 1) * e.value;
              break;
            case 'marketSector':
              // Sector-wide effects: stored under 'sector:<name>' key
              if (e.targetSector) {
                const key = `sector:${e.targetSector}`;
                bundle.marketPriceOverrides[key] =
                  (bundle.marketPriceOverrides[key] ?? 1) * e.value;
              }
              break;
          }
        }

        return bundle;
      },
    }),
    { name: 'news-storage' }
  )
);
