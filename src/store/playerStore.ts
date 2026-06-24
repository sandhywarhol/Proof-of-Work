import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GameEvent, EventConsequences } from '@/types/events';
import { PlayerOpportunityState } from '@/types/opportunity';
import { PlayerJobState } from '@/types/career';
import { PlayerAssetHolding, MarketAsset } from '@/types/economy';
import { SupportedLanguage } from '@/types/i18n';
import { useWorldStore } from './worldStore';
import { useEconomyStore } from './economyStore';
import { useProjectStore } from './projectStore';
import { useQuestStore } from './questStore';
import { useLocationStore } from './locationStore';
import { useHiringStore } from './hiringStore';
import { useDialogStore } from './dialogStore';
import { useNewsStore } from './newsStore';
import { useNpcWorkerStore } from './npcWorkerStore';
import { useCompanyStore } from './companyStore';
import { ALL_DIALOG_TREES } from '@/data/dialogs';
import { NPC_WORKERS } from '@/types/hiring';
import { getSkillGateCapabilities } from '@/data/skill-gates';
import { useDailyLogStore, LogEvent } from './dailyLogStore';
import { PlayerSkill } from '@/types/skills';
import { RelationshipStats, RelationshipLevel } from '@/types/npc';
import careersData from '@/data/careers.json';
import marketAssetsData from '@/data/market-assets.json';
import opportunitiesData from '@/data/opportunities.json';
import { JobDefinition } from '@/types/career';
import { Opportunity } from '@/types/opportunity';

// Types for Character Background & Decisions
export type Gender = 'Male' | 'Female' | 'Non-binary' | 'Other';
export type RelationshipStatus = 'Single' | 'Dating' | 'Married' | 'Divorced';
export type HousingType = 'Family Home' | 'Rent Room' | 'Apartment' | 'Own House';
export type BackgroundSkill = 'Creative' | 'Technology' | 'Corporate' | 'None';
export type DreamType = 'Become Founder' | 'Become Rich' | 'Become Creator' | 'Become Investor' | 'Become Famous' | 'Help Family' | 'Build Community' | 'Financial Freedom' | 'None';

export interface PlayerIdentity {
  name: string;
  gender: Gender;
  avatarUrl?: string;
  characterUrl?: string;
  age: number;
}

export interface PlayerLifeConditions {
  relationshipStatus: RelationshipStatus;
  housing: HousingType;
}

export interface PlayerBackground {
  startingSkill: BackgroundSkill;
  dream: DreamType;
}

export interface PlayerStats {
  energy: number;
  money: number;
  diamonds: number;
  health: number;
  happiness: number;
  mentalHealth: number;
  stress: number;
  focus: number;
  reputation: number;
}

export interface PlayerStore {
  // Base State
  day: number;
  language: SupportedLanguage;
  activeEvent: GameEvent | null;
  hasSeenOnboarding: boolean;
  hasBuilderPass: boolean;
  lastSaved: number;

  identity: PlayerIdentity;
  lifeConditions: PlayerLifeConditions;
  background: PlayerBackground;
  stats: PlayerStats;
  skills: Record<string, PlayerSkill>;
  relationships: Record<string, RelationshipStats>;
  eventHistory: string[]; // List of event IDs that have occurred
  opportunities: Record<string, PlayerOpportunityState>;
  activeJobs: PlayerJobState[];

  // Economy
  portfolio: Record<string, PlayerAssetHolding>;
  marketPrices: Record<string, number>;
  priceHistory: Record<string, number[]>; // last 7 days per asset

  // Actions
  setLanguage: (lang: SupportedLanguage) => void;
  triggerEvent: (event: GameEvent) => void;
  resolveEvent: (consequences: EventConsequences) => void;
  gainSkillXp: (skillId: string, amount: number) => void;
  modifyRelationship: (npcId: string, updates: Partial<RelationshipStats>) => void;
  setIdentity: (identity: Partial<PlayerIdentity>) => void;
  setLifeConditions: (conditions: Partial<PlayerLifeConditions>) => void;
  setBackground: (background: Partial<PlayerBackground>) => void;

  applyForJob: (jobId: string) => void;
  quitJob: (jobId: string) => void;
  buyAsset: (assetId: string, usdAmount: number) => void;
  sellAsset: (assetId: string, units: number) => void;
  buyAssetAtPrice: (assetId: string, usdAmount: number, price: number) => void;
  sellAssetAtPrice: (assetId: string, units: number, price: number) => void;
  updateMarketPrices: (prices: Record<string, number>) => void;
  acceptOpportunity: (opportunityId: string) => void;

  advanceDay: () => void;
  updateStats: (partialStats: Partial<PlayerStats>) => void;
  modifyMoney: (amount: number) => void;
  modifyDiamonds: (amount: number) => void;
  modifyEnergy: (amount: number) => void;
  purchaseBuilderPass: () => void;
  refreshOpportunities: () => void;

  rest: () => void;
  doWorkShift: () => void;

  tutorialQuestsClaimed: string[];
  claimTutorialQuest: (id: string, moneyReward: number, xpRewards: Record<string, number>) => void;

  startNewLife: (identity: PlayerIdentity, background: PlayerBackground) => void;
  markOnboardingSeen: () => void;

}

export const usePlayerStore = create<PlayerStore>()(persist((set, get) => ({
  // Initial State Defaults
  day: 1,
  language: 'en',
  activeEvent: null,
  hasSeenOnboarding: false,
  hasBuilderPass: false,
  lastSaved: Date.now(),
  tutorialQuestsClaimed: [],

  identity: {
    name: "",
    gender: "Other",
    avatarUrl: "/images/Default Character/Default Avatar.png",
    characterUrl: "/images/Default Character/Default character.svg",
    age: 22,
  },

  lifeConditions: {
    relationshipStatus: "Single",
    housing: "Rent Room",
  },

  background: {
    startingSkill: "None",
    dream: "None",
  },

  stats: {
    energy: 100,
    money: 5000, // Fix: was 5,000,000 — startNewLife sets 5k so initial should match
    diamonds: 0,
    health: 100,
    happiness: 80,
    mentalHealth: 100,
    stress: 0,
    focus: 100,
    reputation: 0,
  },

  skills: {}, // Empty at start, filled gradually or initialized on new game
  relationships: {
    // Starting contact
    "npc_004": {
      npcId: "npc_004",
      level: "Close Friend",
      trust: 80,
      respect: 50,
      affinity: 90,
      loyalty: 85,
      influence: 40
    }
  },
  eventHistory: [],
  opportunities: {
    "opp_hackathon_001": {
      opportunityId: "opp_hackathon_001",
      status: "Available",
      daysRemaining: 7
    },
    "opp_grant_001": {
      opportunityId: "opp_grant_001",
      status: "Available",
      daysRemaining: 14
    }
  },

  activeJobs: [],

  // Economy — initialize market prices from base prices
  portfolio: {},
  marketPrices: Object.fromEntries(
    (marketAssetsData as MarketAsset[]).map(a => [a.id, a.basePrice])
  ),
  priceHistory: Object.fromEntries(
    (marketAssetsData as MarketAsset[]).map(a => [a.id, [a.basePrice]])
  ),

  // Actions
  setIdentity: (newIdentity) => set((state) => ({
    identity: { ...state.identity, ...newIdentity }
  })),

  setLifeConditions: (newConditions) => set((state) => ({
    lifeConditions: { ...state.lifeConditions, ...newConditions }
  })),

  setBackground: (newBackground) => set((state) => ({
    background: { ...state.background, ...newBackground }
  })),

  applyForJob: (jobId) => set((state) => {
    if (state.activeJobs.find(j => j.jobId === jobId)) return state;
    return {
      activeJobs: [...state.activeJobs, { jobId, daysActive: 0, performance: 100 }]
    };
  }),

  quitJob: (jobId) => set((state) => ({
    activeJobs: state.activeJobs.filter(j => j.jobId !== jobId)
  })),

  buyAsset: (assetId, usdAmount) => set((state) => {
    const price = state.marketPrices[assetId];
    if (!price || state.stats.money < usdAmount || usdAmount <= 0) return state;
    const unitsToBuy = usdAmount / price;
    const existing = state.portfolio[assetId];
    const newUnits = (existing?.units || 0) + unitsToBuy;
    const newAvgCost = existing
      ? ((existing.avgCostBasis * existing.units) + usdAmount) / newUnits
      : price;
    return {
      stats: { ...state.stats, money: state.stats.money - usdAmount },
      portfolio: {
        ...state.portfolio,
        [assetId]: { assetId, units: newUnits, avgCostBasis: newAvgCost }
      }
    };
  }),

  sellAsset: (assetId, units) => set((state) => {
    const price = state.marketPrices[assetId];
    const existing = state.portfolio[assetId];
    if (!price || !existing || existing.units < units || units <= 0) return state;
    const proceeds = units * price;
    const newUnits = existing.units - units;
    const newPortfolio = { ...state.portfolio };
    if (newUnits <= 0) delete newPortfolio[assetId];
    else newPortfolio[assetId] = { ...existing, units: newUnits };
    return {
      stats: { ...state.stats, money: state.stats.money + proceeds },
      portfolio: newPortfolio
    };
  }),

  buyAssetAtPrice: (assetId, usdAmount, price) => set((state) => {
    if (!price || state.stats.money < usdAmount || usdAmount <= 0) return state;
    const unitsToBuy = usdAmount / price;
    const existing = state.portfolio[assetId];
    const newUnits = (existing?.units || 0) + unitsToBuy;
    const newAvgCost = existing
      ? ((existing.avgCostBasis * existing.units) + usdAmount) / newUnits
      : price;
    return {
      stats: { ...state.stats, money: state.stats.money - usdAmount },
      portfolio: { ...state.portfolio, [assetId]: { assetId, units: newUnits, avgCostBasis: newAvgCost } }
    };
  }),

  sellAssetAtPrice: (assetId, units, price) => set((state) => {
    const existing = state.portfolio[assetId];
    if (!price || !existing || existing.units < units || units <= 0) return state;
    const proceeds = units * price;
    const newUnits = existing.units - units;
    const newPortfolio = { ...state.portfolio };
    if (newUnits <= 0.000001) delete newPortfolio[assetId];
    else newPortfolio[assetId] = { ...existing, units: newUnits };
    return {
      stats: { ...state.stats, money: state.stats.money + proceeds },
      portfolio: newPortfolio
    };
  }),

  updateMarketPrices: (prices) => set((state) => ({
    marketPrices: { ...state.marketPrices, ...prices },
    priceHistory: Object.fromEntries(
      Object.entries(state.priceHistory).map(([id, hist]) =>
        prices[id] ? [id, [...hist.slice(-6), prices[id]]] : [id, hist]
      )
    )
  })),

  // Fix: accept opportunity, apply its successConsequences, mark as Accepted
  acceptOpportunity: (opportunityId) => set((state) => {
    const oppState = state.opportunities[opportunityId];
    if (!oppState || oppState.status !== 'Available') return state;

    const oppDef = (opportunitiesData as Opportunity[]).find(o => o.id === opportunityId);
    const newStats = { ...state.stats };

    if (oppDef?.successConsequences) {
      const cons = oppDef.successConsequences;
      if (cons.money) newStats.money += cons.money;
      if (cons.energy) newStats.energy = Math.max(0, Math.min(100, newStats.energy + cons.energy));
      if (cons.happiness) newStats.happiness = Math.max(0, Math.min(100, newStats.happiness + cons.happiness));
      if (cons.focus) newStats.focus = Math.max(0, Math.min(100, newStats.focus + cons.focus));
      if (cons.stress) newStats.stress = Math.max(0, Math.min(100, newStats.stress + cons.stress));
      // Clamp reputation to 0-100
      if (cons.reputation) newStats.reputation = Math.max(0, Math.min(100, newStats.reputation + cons.reputation));
    }

    return {
      stats: newStats,
      opportunities: {
        ...state.opportunities,
        [opportunityId]: { ...oppState, status: 'Accepted' }
      }
    };
  }),

  advanceDay: () => {
    // ── Phase 0: Snapshot state before any mutations ───────────────────────
    // Using get() instead of set((state) => ...) to avoid the double-commit
    // anti-pattern where both set(finalState) and return finalState both fire.
    const state = get();
    const prevMoney = state.stats.money;
    const prevStress = state.stats.stress;
    const prevEnergy = state.stats.energy;
    const prevFundingStage = useCompanyStore.getState().fundingStage;
    const prevNpcStates   = useNpcWorkerStore.getState().states;
    const prevProjects    = useProjectStore.getState().activeProjects.map(p => ({ id: p.id, stage: p.stage }));

    // ── Phase 1: Side effects on other stores (deterministic order) ────────

    // 1a. Living expenses & economy
    const economyState = useEconomyStore.getState();
    const dailyLivingCost = economyState.getDailyCosts();
    const maturedFunds = economyState.processDailyEconomyUpdates();

    // 1b. News effects — expire old, build today's bundle
    const nextDay = state.day + 1;
    const newsState = useNewsStore.getState();
    newsState.tickNewsEffects(nextDay);
    const effectBundle = newsState.getEffectBundle(nextDay);

    // 1c. Project daily updates (work, revenue, incidents)
    const projectUpdates = useProjectStore.getState().processDailyUpdates();
    const projectEnergyCost = projectUpdates.energyCost;
    const projectMoneyCost  = projectUpdates.moneyCost;
    const projectRevenue    = projectUpdates.moneyRevenue * effectBundle.projectRevenueMultiplier;

    // 1d. Hiring — generate new applicants
    useHiringStore.getState().processDailyApplications(
      nextDay,
      effectBundle.hiringPoolMultiplier,
      effectBundle.salaryExpectationMultiplier,
    );

    // 1e. NPC autonomous events (raise requests, quit notices)
    useNpcWorkerStore.getState().processNpcAutonomousEvents(nextDay);

    // 1f. Dialog trigger evaluation
    useDialogStore.getState().checkAndQueueDialogs(ALL_DIALOG_TREES, nextDay);

    // 1g. NPC mood shifts from news
    if (effectBundle.npcMoodShifts.length > 0) {
      const npcStore = useNpcWorkerStore.getState();
      for (const [npcId, npcState] of Object.entries(npcStore.states)) {
        if (!npcState.isHired) continue;
        const npcDef = NPC_WORKERS.find(n => n.id === npcId);
        if (!npcDef) continue;
        for (const shift of effectBundle.npcMoodShifts) {
          if (npcDef.personality.includes(shift.traitFilter as typeof npcDef.personality[number])) {
            npcStore.setMood(npcId, shift.targetMood);
          }
        }
      }
    }

    // ── Phase 2: Calculate new player state ───────────────────────────────

    let totalIncome = 0;
    let totalEnergyDrain = 0;
    const allJobs = careersData as JobDefinition[];
    const updatedJobs = state.activeJobs.map(jobState => {
      const def = allJobs.find(j => j.id === jobState.jobId);
      if (def && !jobState.isSuspended) {
        totalIncome += def.dailyIncome.amount;
        totalEnergyDrain += def.dailyEnergyCost;
        return { ...jobState, daysActive: jobState.daysActive + 1 };
      }
      return jobState;
    });

    const assetBuff = economyState.getPersonalAssetBuffs();
    const locState  = useLocationStore.getState();
    const curLoc    = locState.locations.find(l => l.id === locState.currentLocationId);
    const energyBuff = curLoc?.buffs.find(b => b.type === 'EnergyRecovery')?.value ?? 1.0;

    const baseLivingCost = Math.max(0, dailyLivingCost - assetBuff.livingCostReduction);
    const adjustedDailyLivingCost = baseLivingCost * effectBundle.livingCostMultiplier;

    let newMoney  = state.stats.money + totalIncome + projectRevenue + maturedFunds
                    - adjustedDailyLivingCost - projectMoneyCost;
    let newEnergy = state.stats.energy + 50 * energyBuff + assetBuff.dailyEnergyBonus
                    - totalEnergyDrain - projectEnergyCost;
    let newHappiness   = state.stats.happiness;
    let newHealth      = state.stats.health;
    let newStress      = state.stats.stress;
    let newMentalHealth = state.stats.mentalHealth;

    let burnout = false;
    if (newEnergy < 0) {
      burnout = true;
      newEnergy = 0;
      newStress = Math.min(100, newStress + 40);
      newHealth = Math.max(0, newHealth - 20);
      newHappiness = Math.max(0, newHappiness - 30);
      // Medical/recovery cost scales with wealth — bootstrappers can't afford the same care
      const burnoutCost = newMoney > 20000 ? 2000 : newMoney > 5000 ? 500 : 100;
      newMoney -= burnoutCost;
    } else {
      newEnergy = Math.min(100, newEnergy);
      newStress = Math.max(0, newStress - 5);
    }

    const gates = getSkillGateCapabilities(state.skills);
    if (gates.dailyStressBonus > 0)
      newStress = Math.max(0, newStress - gates.dailyStressBonus);

    if (assetBuff.dailyHappiness > 0)
      newHappiness = Math.min(100, newHappiness + assetBuff.dailyHappiness);
    if (assetBuff.dailyStressReduction > 0)
      newStress = Math.max(0, newStress - assetBuff.dailyStressReduction);

    if (effectBundle.dailyPlayerMorale !== 0)
      newHappiness = Math.max(0, Math.min(100, newHappiness + effectBundle.dailyPlayerMorale));

    if (newStress > 70) newMentalHealth = Math.max(0, newMentalHealth - 2);
    else if (newStress < 30) newMentalHealth = Math.min(100, newMentalHealth + 1);

    // Debt distress tracking
    if (newMoney < 0) {
      newStress = Math.min(100, newStress + 20);
      newMentalHealth = Math.max(0, newMentalHealth - 10);
      economyState.setDaysInDebtDistress(economyState.daysInDebtDistress + 1);
    } else {
      economyState.setDaysInDebtDistress(0);
    }

    // Market simulation
    const allAssets = marketAssetsData as MarketAsset[];
    const newPrices  = { ...state.marketPrices };
    const newHistory = { ...state.priceHistory };
    const worldState = useWorldStore.getState();
    const newsImpacts: Record<string, number> = {};
    worldState.newsFeed.forEach(news => {
      if (news.impacts?.marketAssetIds) {
        Object.entries(news.impacts.marketAssetIds).forEach(([assetId, pct]) => {
          newsImpacts[assetId] = (newsImpacts[assetId] ?? 0) + pct * 0.1;
        });
      }
    });
    allAssets.forEach(asset => {
      const cur   = newPrices[asset.id] ?? asset.basePrice;
      const rand  = (Math.random() * 2 - 1) * asset.volatility;
      const boost = newsImpacts[asset.id] ?? 0;
      const adm   =
        (effectBundle.marketPriceOverrides[asset.id] ?? 1) *
        (effectBundle.marketPriceOverrides[`sector:${(asset as MarketAsset & { sector?: string }).sector ?? ''}`] ?? 1);
      newPrices[asset.id] = parseFloat(Math.max(cur * 0.01, cur * (1 + rand + boost) * adm).toFixed(4));
      const hist = [...(newHistory[asset.id] || [cur]), newPrices[asset.id]];
      newHistory[asset.id] = hist.slice(-7);
    });

    // World & quest updates
    worldState.generateDailyNews(nextDay);
    if (nextDay % 7 === 0) worldState.advanceWeek();
    const questStore = useQuestStore.getState();
    questStore.generateDailyQuests();
    questStore.openMorningBrief();

    // Opportunities decay
    const updatedOpportunities: Record<string, PlayerOpportunityState> = {};
    Object.entries(state.opportunities).forEach(([id, opp]) => {
      if (opp.status === 'Available') {
        const remaining = opp.daysRemaining - 1;
        updatedOpportunities[id] = { ...opp, daysRemaining: remaining, status: remaining <= 0 ? 'Expired' : 'Available' };
      } else {
        updatedOpportunities[id] = opp;
      }
    });

    // ── Phase 3: Single atomic commit ─────────────────────────────────────
    const finalStats = {
      energy: newEnergy, money: newMoney,
      diamonds: state.stats.diamonds,
      health: newHealth, happiness: newHappiness,
      mentalHealth: newMentalHealth, stress: newStress,
      focus: state.stats.focus, reputation: state.stats.reputation,
    };

    set({
      day: nextDay,
      stats: finalStats,
      activeJobs: updatedJobs,
      opportunities: updatedOpportunities,
      marketPrices: newPrices,
      priceHistory: newHistory,
    });

    // ── Phase 4: Post-commit side effects ──────────────────────────────────

    if (economyState.daysInDebtDistress >= 3 && newMoney < 0)
      economyState.processBankruptcy();

    const allProjects = [
      ...useProjectStore.getState().activeProjects,
      ...useProjectStore.getState().archivedProjects,
    ];
    useCompanyStore.getState().processDailyCompanyUpdate(nextDay, finalStats, allProjects);

    // ── Phase 5: Build daily log ───────────────────────────────────────────
    const logEvents: LogEvent[] = [];
    const moneyDelta = newMoney - prevMoney;

    // Money breakdown
    if (totalIncome > 0)
      logEvents.push({ category: 'money', icon: '💼', text: `Job income: +$${totalIncome.toLocaleString()}` });
    if (projectRevenue > 0)
      logEvents.push({ category: 'money', icon: '📦', text: `Project revenue: +$${Math.round(projectRevenue).toLocaleString()}` });
    if (maturedFunds > 0)
      logEvents.push({ category: 'money', icon: '🏦', text: `Savings matured: +$${maturedFunds.toLocaleString()}` });
    if (adjustedDailyLivingCost > 0)
      logEvents.push({ category: 'money', icon: '🏠', text: `Living costs: -$${Math.round(adjustedDailyLivingCost).toLocaleString()}` });
    if (projectMoneyCost > 0)
      logEvents.push({ category: 'money', icon: '⚙️', text: `Project costs: -$${Math.round(projectMoneyCost).toLocaleString()}` });
    if (burnout)
      logEvents.push({ category: 'personal', icon: '😵', text: 'Burned out! Lost health, happiness and emergency funds.' });

    // Project stage transitions
    const afterProjects = useProjectStore.getState().activeProjects;
    for (const prev of prevProjects) {
      const after = afterProjects.find(p => p.id === prev.id);
      if (after && after.stage !== prev.stage)
        logEvents.push({ category: 'project', icon: '🚀', text: `${after.customName || after.templateId}: ${prev.stage} → ${after.stage}` });
    }

    // NPC events (raise requests or quit notices that appeared today)
    const afterNpcStates = useNpcWorkerStore.getState().states;
    for (const [npcId, afterState] of Object.entries(afterNpcStates)) {
      const prevState = prevNpcStates[npcId];
      if (!prevState) continue;
      const npcDef = NPC_WORKERS.find(n => n.id === npcId);
      if (!npcDef) continue;
      if (!prevState.raiseRequest && afterState.raiseRequest)
        logEvents.push({ category: 'npc', icon: '💬', text: `${npcDef.name} is requesting a raise.` });
      if (!prevState.quitNotice && afterState.quitNotice)
        logEvents.push({ category: 'npc', icon: '🚪', text: `${npcDef.name} has handed in their notice.` });
    }

    // Company stage advancement
    const newFundingStage = useCompanyStore.getState().fundingStage;
    if (newFundingStage !== prevFundingStage)
      logEvents.push({ category: 'company', icon: '🏆', text: `Company advanced to ${newFundingStage.replace(/_/g, ' ').toUpperCase()}!` });

    if (newMoney < 0)
      logEvents.push({ category: 'money', icon: '⚠️', text: 'Negative balance — days in debt: ' + economyState.daysInDebtDistress });

    useDailyLogStore.getState().pushEntry({
      day: nextDay,
      moneyDelta,
      stressDelta: newStress - prevStress,
      energyDelta: newEnergy - prevEnergy,
      events: logEvents,
    });
  },

  setLanguage: (lang) => set({ language: lang }),

  triggerEvent: (event) => set({ activeEvent: event }),

  resolveEvent: (consequences) => set((state) => {
    const newStats = { ...state.stats };
    if (consequences.money) newStats.money += consequences.money;
    if (consequences.energy) newStats.energy = Math.max(0, Math.min(100, newStats.energy + consequences.energy));
    if (consequences.happiness) newStats.happiness = Math.max(0, Math.min(100, newStats.happiness + consequences.happiness));
    // Fix: clamp reputation to 0-100
    if (consequences.reputation) newStats.reputation = Math.max(0, Math.min(100, newStats.reputation + consequences.reputation));
    if (consequences.focus) newStats.focus = Math.max(0, Math.min(100, newStats.focus + consequences.focus));
    if (consequences.stress) newStats.stress = Math.max(0, Math.min(100, newStats.stress + consequences.stress));
    if (consequences.health) newStats.health = Math.max(0, Math.min(100, newStats.health + consequences.health));

    const newRelationships = { ...state.relationships };
    if (consequences.relationshipChanges) {
      consequences.relationshipChanges.forEach(change => {
        const npcId = change.npcId;
        const currentRel = newRelationships[npcId] || {
          npcId, level: 'Acquaintance', trust: 0, respect: 0, affinity: 0, loyalty: 0, influence: 0
        };
        newRelationships[npcId] = {
          ...currentRel,
          trust: Math.max(0, Math.min(100, currentRel.trust + (change.trustChange || 0))),
          respect: Math.max(0, Math.min(100, currentRel.respect + (change.respectChange || 0))),
          affinity: Math.max(0, Math.min(100, currentRel.affinity + (change.affinityChange || 0))),
          loyalty: Math.max(0, Math.min(100, currentRel.loyalty + (change.loyaltyChange || 0))),
          influence: Math.max(0, Math.min(100, currentRel.influence + (change.influenceChange || 0))),
        };
      });
    }

    const newOpportunities = { ...state.opportunities };
    if (consequences.unlockOpportunity) {
      newOpportunities[consequences.unlockOpportunity] = {
        opportunityId: consequences.unlockOpportunity,
        status: 'Available',
        daysRemaining: 7
      };
    }

    let nextEventHistory = [...state.eventHistory];
    if (state.activeEvent) {
      nextEventHistory.push(state.activeEvent.id);
    }

    return {
      stats: newStats,
      relationships: newRelationships,
      opportunities: newOpportunities,
      eventHistory: nextEventHistory,
      activeEvent: null
    };
  }),

  gainSkillXp: (skillId, amount) => {
    set((state) => {
      // Compound multipliers: learning skill gate × personal assets × news effects
      const gates       = getSkillGateCapabilities(state.skills);
      const newsBundle  = useNewsStore.getState().getEffectBundle(state.day);
      const newsXpMult  = newsBundle.skillXpMultipliers[skillId] ?? newsBundle.skillXpMultipliers['all'] ?? 1;
      const assetXpMult = useEconomyStore.getState().getPersonalAssetBuffs().skillXpMultiplier;
      const multiplier  = gates.xpMultiplier * newsXpMult * assetXpMult;
      const adjustedAmount = Math.round(amount * multiplier);

      const currentSkill = state.skills[skillId] || { id: skillId, level: 0, xp: 0 };
      let newXp = currentSkill.xp + adjustedAmount;
      let newLevel = currentSkill.level;

      while (newXp >= 100 && newLevel < 100) {
        newXp -= 100;
        newLevel += 1;
      }

      return {
        skills: {
          ...state.skills,
          [skillId]: { ...currentSkill, level: newLevel, xp: newXp }
        }
      };
    });
    useQuestStore.getState().completeQuestByCategory('Skill');
  },

  modifyRelationship: (npcId, updates) => set((state) => {
    const currentRel = state.relationships[npcId] || {
      npcId, level: 'Stranger' as const, trust: 0, respect: 0, affinity: 0, loyalty: 0, influence: 0
    };
    const newTrust    = Math.max(0, Math.min(100, (currentRel.trust    || 0) + (updates.trust    || 0)));
    const newRespect  = Math.max(0, Math.min(100, (currentRel.respect  || 0) + (updates.respect  || 0)));
    const newAffinity = Math.max(0, Math.min(100, (currentRel.affinity || 0) + (updates.affinity || 0)));
    const newLoyalty  = Math.max(0, Math.min(100, (currentRel.loyalty  || 0) + (updates.loyalty  || 0)));
    const newInfluence= Math.max(0, Math.min(100, (currentRel.influence|| 0) + (updates.influence|| 0)));
    const score = Math.floor((newTrust + newRespect + newAffinity + newLoyalty) / 4);
    const newLevel =
      score >= 85 ? 'Best Friend' :
      score >= 65 ? 'Close Friend' :
      score >= 45 ? 'Friend' :
      score >= 20 ? 'Acquaintance' : 'Stranger';
    return {
      relationships: {
        ...state.relationships,
        [npcId]: { ...currentRel, trust: newTrust, respect: newRespect, affinity: newAffinity, loyalty: newLoyalty, influence: newInfluence, level: newLevel as RelationshipLevel }
      }
    };
  }),

  updateStats: (partialStats) => set((state) => ({
    stats: { ...state.stats, ...partialStats }
  })),

  modifyMoney: (amount) => set((state) => ({
    stats: {
      ...state.stats,
      money: state.stats.money + amount
    }
  })),

  modifyDiamonds: (amount) => set((state) => ({
    stats: {
      ...state.stats,
      diamonds: state.stats.diamonds + amount
    }
  })),

  modifyEnergy: (amount) => set((state) => {
    // Apply skill gate energy saving to costs (negative amounts only)
    const effective = amount < 0
      ? Math.ceil(amount * (1 - getSkillGateCapabilities(state.skills).energySavingFraction))
      : amount;
    return { stats: { ...state.stats, energy: Math.max(0, Math.min(100, state.stats.energy + effective)) } };
  }),

  startNewLife: (identity, background) => {
    // Reset all persisted stores to initial state
    useHiringStore.getState().resetHiring();
    useProjectStore.getState().resetProjects();
    useCompanyStore.getState().resetCompany();
    useEconomyStore.getState().resetEconomy();
    useNpcWorkerStore.getState().resetNpcWorkers();
    useQuestStore.getState().resetQuests();
    useWorldStore.getState().resetWorld();
    useLocationStore.getState().resetLocation();
    useNewsStore.getState().resetNews();
    useDialogStore.getState().resetDialogs();
    useDailyLogStore.getState().dismissSummary();

    set((state) => {
      // Apply starting skills based on chosen background
      const startingSkills: Record<string, PlayerSkill> = {};
      if (background.startingSkill === 'Technology') {
      startingSkills['sk_programming'] = { id: 'sk_programming', level: 1, xp: 30 };
      startingSkills['sk_learning'] = { id: 'sk_learning', level: 1, xp: 0 };
    } else if (background.startingSkill === 'Creative') {
      startingSkills['sk_design'] = { id: 'sk_design', level: 1, xp: 30 };
      startingSkills['sk_communication'] = { id: 'sk_communication', level: 1, xp: 0 };
    } else if (background.startingSkill === 'Corporate') {
      startingSkills['sk_communication'] = { id: 'sk_communication', level: 2, xp: 0 };
      startingSkills['sk_leadership'] = { id: 'sk_leadership', level: 1, xp: 0 };
    }

    return {
      day: 1,
      hasSeenOnboarding: false,
      activeEvent: null,
      hasBuilderPass: false,
      tutorialQuestsClaimed: [],
      identity: { ...state.identity, ...identity },
      background: { ...state.background, ...background },
      stats: {
        energy: 100,
        money: 5000,
        diamonds: 0,
        health: 100,
        happiness: 80,
        mentalHealth: 100,
        stress: 0,
        focus: 100,
        reputation: 0,
      },
      skills: startingSkills,
      eventHistory: [],
      opportunities: {},
      activeJobs: [],
      portfolio: {}
    };
  });
},

  purchaseBuilderPass: () => set({ hasBuilderPass: true }),

  // Fix: refresh from actual opportunities data, randomised
  refreshOpportunities: () => set(() => {
    const allOpps = opportunitiesData as Opportunity[];
    const shuffled = [...allOpps].sort(() => 0.5 - Math.random());
    const picked = shuffled.slice(0, 2);
    const newOpportunities: Record<string, PlayerOpportunityState> = {};
    picked.forEach(opp => {
      newOpportunities[opp.id] = {
        opportunityId: opp.id,
        status: 'Available',
        daysRemaining: opp.durationDays
      };
    });
    return { opportunities: newOpportunities };
  }),

  rest: () => {
    set((state) => ({
      stats: {
        ...state.stats,
        energy: Math.min(100, state.stats.energy + 30),
        stress: Math.max(0, state.stats.stress - 15),
        happiness: Math.min(100, state.stats.happiness + 5),
        mentalHealth: Math.min(100, state.stats.mentalHealth + 3),
      }
    }));
    useQuestStore.getState().completeQuestByCategory('Wellness');
  },

  doWorkShift: () => {
    const state = usePlayerStore.getState();
    if (state.activeJobs.length === 0) return;
    if (state.stats.energy < 15) return;
    const allJobs = careersData as JobDefinition[];
    const bonusIncome = state.activeJobs.reduce((sum, js) => {
      const def = allJobs.find(j => j.id === js.jobId);
      return sum + (def ? Math.floor(def.dailyIncome.amount * 0.5) : 25);
    }, 0);
    set((state) => ({
      stats: {
        ...state.stats,
        energy: Math.max(0, state.stats.energy - 15),
        stress: Math.min(100, state.stats.stress + 5),
        money: state.stats.money + bonusIncome,
      }
    }));
    useQuestStore.getState().completeQuestByCategory('Career');
  },

  markOnboardingSeen: () => set({ hasSeenOnboarding: true }),

  claimTutorialQuest: (id, moneyReward, xpRewards) => {
    const state = get();
    if (state.tutorialQuestsClaimed.includes(id)) return;
    set((s) => ({
      tutorialQuestsClaimed: [...s.tutorialQuestsClaimed, id],
      stats: { ...s.stats, money: s.stats.money + moneyReward },
    }));
    Object.entries(xpRewards).forEach(([skillId, xp]) => {
      get().gainSkillXp(skillId, xp);
    });
  },
}), {
  name: 'player-storage',
  version: 2,
  migrate: (persisted: unknown) => {
    const s = persisted as Partial<PlayerStore>;
    return { ...s, tutorialQuestsClaimed: s.tutorialQuestsClaimed ?? [] };
  },
  partialize: (state) => ({
    day: state.day,
    language: state.language,
    activeEvent: null,
    hasSeenOnboarding: state.hasSeenOnboarding,
    hasBuilderPass: state.hasBuilderPass,
    lastSaved: state.lastSaved,
    identity: state.identity,
    lifeConditions: state.lifeConditions,
    background: state.background,
    stats: state.stats,
    skills: state.skills,
    relationships: state.relationships,
    eventHistory: state.eventHistory,
    opportunities: state.opportunities,
    activeJobs: state.activeJobs,
    portfolio: state.portfolio,
    marketPrices: state.marketPrices,
    priceHistory: state.priceHistory,
    tutorialQuestsClaimed: state.tutorialQuestsClaimed,
  }),
}));
