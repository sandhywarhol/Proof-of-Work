export type TrendState = 'Emerging' | 'Growing' | 'Booming' | 'Stable' | 'Declining' | 'Crash' | 'Recovery';
export type TrendType = 'Micro' | 'Macro' | 'Secret';

export interface IndustryTrend {
  id: string;
  industry: string;
  state: TrendState;
  type: TrendType;
  durationDays: number;
  daysActive: number;
  modifiers: {
    opportunityRate?: number;
    fundingMultiplier?: number;
    assetPriceImpact?: number;
    jobDemand?: number;
  };
}

export type NewsCategory =
  | 'Technology' | 'AI' | 'Web3' | 'Startup' | 'Investment'
  | 'Politics' | 'Economy' | 'Creator Economy' | 'Education'
  | 'Community' | 'Health' | 'Global Affairs' | 'Entertainment' | 'Gossip';
export type NewsBias = 'Positive' | 'Negative' | 'Neutral' | 'Sensational' | 'Rumor';

// ─── News Effect System ───────────────────────────────────────────────────────
// Every WorldNews item can carry a list of effects that become active after
// effectDelayDays and expire after effectDurationDays.

export type NewsEffectType =
  | 'marketPrice'           // specific asset price +/- (value: multiplier, targetId: assetId)
  | 'marketSector'          // all assets in a sector (value: multiplier, targetSector: sector name)
  | 'projectSuccessRate'    // project action success multiplier (value: multiplier e.g. 1.2)
  | 'projectRevenue'        // passive project revenue multiplier (value: multiplier)
  | 'fundingChance'         // investor pitch / grant success multiplier (value: multiplier)
  | 'npcMoodShift'          // shift mood for NPCs with matching personality (targetId: personality trait, targetSector: NpcMoodState)
  | 'hiringPool'            // applicant count multiplier (value: multiplier)
  | 'salaryExpectation'     // NPC salary demand multiplier (value: multiplier)
  | 'livingCostMultiplier'  // daily living cost multiplier (value: multiplier)
  | 'spawnOpportunity'      // spawn an opportunity by ID (targetId: opportunityId)
  | 'skillXpMultiplier'     // XP gain multiplier for a skill category (targetId: skill category, value: multiplier)
  | 'playerMorale';         // daily happiness delta (value: absolute number, e.g. -5 or +3)

export interface NewsEffect {
  type: NewsEffectType;
  // Which specific target is affected (assetId, opportunityId, skill category, NPC trait):
  targetId?: string;
  // For sector-wide effects (e.g. 'AI', 'Web3', 'DeFi'):
  targetSector?: string;
  // Multiplier (1.2 = +20%, 0.8 = −20%) or absolute delta (for playerMorale):
  value: number;
  // Human-readable summary shown in admin panel and news tooltip:
  label?: string;
}

export interface ActiveNewsEffect {
  newsId: string;
  newsHeadline: string;  // id (Indonesian) headline for display
  effect: NewsEffect;
  activeSince: number;   // game day when effect starts
  activeUntil: number;   // game day when effect expires (exclusive)
}

// Aggregated snapshot of all currently active news effects.
// Used by projectStore, playerStore, etc. — called once per advanceDay tick.
export interface NewsEffectBundle {
  projectSuccessMultiplier: number;
  projectRevenueMultiplier: number;
  fundingChanceMultiplier: number;
  livingCostMultiplier: number;
  hiringPoolMultiplier: number;
  salaryExpectationMultiplier: number;
  dailyPlayerMorale: number;            // absolute delta applied to happiness each day
  npcMoodShifts: Array<{ traitFilter: string; targetMood: string }>;
  spawnOpportunityIds: string[];
  skillXpMultipliers: Record<string, number>;  // skillCategory → multiplier
  marketPriceOverrides: Record<string, number>; // assetId → multiplier
}

export const EMPTY_EFFECT_BUNDLE: NewsEffectBundle = {
  projectSuccessMultiplier: 1,
  projectRevenueMultiplier: 1,
  fundingChanceMultiplier: 1,
  livingCostMultiplier: 1,
  hiringPoolMultiplier: 1,
  salaryExpectationMultiplier: 1,
  dailyPlayerMorale: 0,
  npcMoodShifts: [],
  spawnOpportunityIds: [],
  skillXpMultipliers: {},
  marketPriceOverrides: {},
};

// ─── WorldNews ────────────────────────────────────────────────────────────────

export interface WorldNews {
  id: string;
  headline: { en: string; id: string };
  body: { en: string; id: string };
  category: NewsCategory;
  bias: NewsBias;
  day: number;

  // Default delay: 1 day (news published today → effects start tomorrow)
  effectDelayDays?: number;
  // Default duration: 3 days
  effectDurationDays?: number;

  effects?: NewsEffect[];

  // Legacy impact format (still supported by worldStore templates):
  impacts?: {
    marketAssetIds?: Record<string, number>;
    industryModifiers?: Record<string, number>;
    unlockOpportunityId?: string;
  };

  isTrue?: boolean;
  isAdminPost?: boolean;
}

// ─── Global Event ─────────────────────────────────────────────────────────────

export interface GlobalEvent {
  id: string;
  name: { en: string; id: string };
  description: { en: string; id: string };
  type: 'Opportunity' | 'Crisis' | 'Neutral';
  daysRemaining: number;
  globalModifiers: {
    livingCostMultiplier?: number;
    investmentReturnMultiplier?: number;
    jobAvailability?: number;
  };
}
