export type AssetCategory = 'Crypto' | 'Stock' | 'NFT' | 'StartupEquity' | 'Property';
export type MarketSeason = 'Bull' | 'Bear' | 'Sideways';

export interface MarketAsset {
  id: string;
  ticker: string;
  name: string;
  category: AssetCategory;
  basePrice: number;
  volatility: number;
  seasonSensitivity: number;
  color: string;
}

export interface PlayerAssetHolding {
  assetId: string;
  units: number;
  avgCostBasis: number;
}

export type PersonalAssetCategory =
  | 'Laptop' | 'PC' | 'Smartphone' | 'Camera'
  | 'Vehicle' | 'House' | 'Luxury';

// Aggregated snapshot of all active personal-asset buffs.
// Re-computed each advanceDay from owned assets by getPersonalAssetBuffs().
export interface PersonalAssetBuffBundle {
  skillXpMultiplier: number;          // product of all asset XP multipliers
  projectContributionPerDay: number;  // sum of bonus work units/day
  dailyHappiness: number;             // sum of daily happiness bonuses
  dailyStressReduction: number;       // sum of daily stress reductions
  dailyEnergyBonus: number;           // sum of daily energy bonuses
  livingCostReduction: number;        // sum subtracted from daily living cost
  travelCostFree: boolean;            // true if any vehicle grants free travel
}

export const EMPTY_ASSET_BUFF_BUNDLE: PersonalAssetBuffBundle = {
  skillXpMultiplier: 1,
  projectContributionPerDay: 0,
  dailyHappiness: 0,
  dailyStressReduction: 0,
  dailyEnergyBonus: 0,
  livingCostReduction: 0,
  travelCostFree: false,
};

export interface PersonalAsset {
  id: string;
  name: { en: string; id: string };
  description?: { en: string; id: string };
  category: PersonalAssetCategory;
  price: number;

  // ── Catalog fields (defined in JSON, never change) ────────────────────────
  maintenanceCostPerDay: number;  // daily cost while owned (charged in getDailyCosts)
  repairCost: number;             // one-time cost to restore condition to 100
  depreciationRate: number;       // condition lost per day at base rate (e.g. 0.3)

  // ── Runtime state (set on purchase, mutated by daily tick) ────────────────
  condition: number;       // 0–100; buffs scale with condition
  currentValue: number;    // resale value (depreciated)
  purchasedDay: number;

  // ── Buffs ─────────────────────────────────────────────────────────────────
  buffs: {
    // NEW — primary buff system:
    skillXpMultiplier?: number;          // e.g. 1.25 = +25% XP across all skills
    projectContributionPerDay?: number;  // +N bonus work units added daily to active projects
    dailyHappiness?: number;             // +N happiness per day (absolute)
    dailyStressReduction?: number;       // -N stress per day (absolute)
    dailyEnergyBonus?: number;           // +N energy per day (absolute)
    livingCostReduction?: number;        // -$N subtracted from daily living cost
    travelCostFree?: boolean;            // location travel costs nothing while owned

    // Legacy — kept for backward compat with existing JSON and UI:
    productivityBonus?: number;   // multiplier (1.1 = +10%) — maps to skillXpMultiplier
    learningBonus?: number;       // multiplier (1.1 = +10%) — maps to skillXpMultiplier
    mobilityBonus?: number;       // multiplier — maps to travelCostFree if >= 2
    happinessBonus?: number;      // multiplier — not used in new system (dailyHappiness is used)
  };
}

export interface Subscription {
  id: string;
  name: string;
  monthlyCost: number;
  buffs: {
    productivityBonus?: number;
    learningBonus?: number;
    speedBonus?: number;
  };
}

export interface Debt {
  id: string;
  lenderName: string;
  principal: number;
  remainingAmount: number;
  interestRate: number;
  minimumMonthlyPayment: number;
  collateralProjectId?: string;
}

export interface TimeDeposit {
  id: string;
  amount: number;
  daysRemaining: number;
  interestRate: number;
}

export type LifestyleLevel = 'Frugal' | 'Balanced' | 'Aggressive' | 'Luxury';

export interface LivingCost {
  housing: number;
  food: number;
  transportation: number;
  internet: number;
  utilities: number;
  insurance: number;
}
