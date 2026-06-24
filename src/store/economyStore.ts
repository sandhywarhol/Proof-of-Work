import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  PersonalAsset, Subscription, Debt, LifestyleLevel, LivingCost, TimeDeposit,
  PersonalAssetBuffBundle, EMPTY_ASSET_BUFF_BUNDLE,
} from '@/types/economy';

export interface EconomyStore {
  personalAssets: PersonalAsset[];
  subscriptions: Subscription[];
  debts: Debt[];
  lifestyle: LifestyleLevel;
  savings: number;
  timeDeposits: TimeDeposit[];
  livingCost: LivingCost;
  daysInDebtDistress: number;

  setLifestyle: (lifestyle: LifestyleLevel) => void;
  buyPersonalAsset: (asset: PersonalAsset, purchasedDay?: number) => void;
  sellPersonalAsset: (assetId: string) => void;
  repairPersonalAsset: (assetId: string) => void;
  addSubscription: (sub: Subscription) => void;
  cancelSubscription: (subId: string) => void;
  takeDebt: (debt: Debt) => void;
  payDebt: (debtId: string, amount: number) => void;
  deposit: (amount: number) => void;
  resetEconomy: () => void;
  withdraw: (amount: number) => void;
  addTimeDeposit: (td: TimeDeposit) => void;
  setDaysInDebtDistress: (days: number) => void;

  getDailyCosts: () => number;
  processDailyEconomyUpdates: () => number;
  processBankruptcy: () => void;
  getPersonalAssetBuffs: () => PersonalAssetBuffBundle;
  getResaleValue: (assetId: string) => number;
}

const getLivingCost = (lifestyle: LifestyleLevel): LivingCost => {
  switch (lifestyle) {
    case 'Frugal':      return { housing: 100,  food: 150,  transportation: 50,  internet: 30,  utilities: 40,  insurance: 0   };
    case 'Balanced':    return { housing: 400,  food: 300,  transportation: 100, internet: 50,  utilities: 80,  insurance: 50  };
    case 'Aggressive':  return { housing: 800,  food: 500,  transportation: 200, internet: 100, utilities: 150, insurance: 100 };
    case 'Luxury':      return { housing: 2000, food: 1000, transportation: 500, internet: 200, utilities: 300, insurance: 200 };
    default:            return { housing: 400,  food: 300,  transportation: 100, internet: 50,  utilities: 80,  insurance: 50  };
  }
};

// condition 0–100 → effective buff scale 0.0–1.0
function conditionScale(condition: number): number {
  if (condition >= 50) return 1.0;
  if (condition >= 25) return 0.6;
  if (condition >= 10) return 0.3;
  return 0; // broken
}

export const useEconomyStore = create<EconomyStore>()(
  persist(
    (set, get) => ({
      personalAssets: [],
      subscriptions: [],
      debts: [],
      lifestyle: 'Balanced',
      livingCost: getLivingCost('Balanced'),
      savings: 0,
      timeDeposits: [],
      daysInDebtDistress: 0,

      setLifestyle: (lifestyle) => set({ lifestyle, livingCost: getLivingCost(lifestyle) }),

      buyPersonalAsset: (asset, purchasedDay = 0) => {
        if (get().personalAssets.some(a => a.id === asset.id)) return;
        const owned: PersonalAsset = {
          ...asset,
          condition: 100,
          currentValue: Math.round(asset.price * 0.7),
          purchasedDay,
          maintenanceCostPerDay: asset.maintenanceCostPerDay ?? 0,
          repairCost: asset.repairCost ?? Math.round(asset.price * 0.15),
          depreciationRate: asset.depreciationRate ?? 0.2,
        };
        set((state) => ({ personalAssets: [...state.personalAssets, owned] }));
      },

      sellPersonalAsset: (assetId) => set((state) => ({
        personalAssets: state.personalAssets.filter(a => a.id !== assetId),
      })),

      repairPersonalAsset: (assetId) => set((state) => ({
        personalAssets: state.personalAssets.map(a =>
          a.id !== assetId ? a : { ...a, condition: 100, currentValue: Math.round(a.price * 0.7) }
        ),
      })),

      addSubscription: (sub) => set((state) => {
        if (state.subscriptions.find(s => s.id === sub.id)) return state;
        return { subscriptions: [...state.subscriptions, sub] };
      }),

      cancelSubscription: (subId) => set((state) => ({
        subscriptions: state.subscriptions.filter(s => s.id !== subId)
      })),

      takeDebt: (debt) => set((state) => ({ debts: [...state.debts, debt] })),

      payDebt: (debtId, amount) => set((state) => ({
        debts: state.debts.map(d =>
          d.id !== debtId ? d : { ...d, remainingAmount: Math.max(0, d.remainingAmount - amount) }
        ).filter(d => d.remainingAmount > 0)
      })),

      deposit: (amount) => set((state) => ({ savings: state.savings + amount })),
      withdraw: (amount) => set((state) => ({ savings: Math.max(0, state.savings - amount) })),
      addTimeDeposit: (td) => set((state) => ({ timeDeposits: [...state.timeDeposits, td] })),

      getResaleValue: (assetId) => {
        const asset = get().personalAssets.find(a => a.id === assetId);
        return asset?.currentValue ?? 0;
      },

      getDailyCosts: (): number => {
        const state = get();
        const lc = state.livingCost;

        const dailyLiving = (lc.housing + lc.food + lc.transportation + lc.internet + lc.utilities + lc.insurance) / 30;
        const dailySubs   = state.subscriptions.reduce((s, sub) => s + sub.monthlyCost, 0) / 30;

        let dailyDebt = 0;
        const updatedDebts = state.debts.map((d) => {
          dailyDebt += (d.minimumMonthlyPayment || 0) / 30;
          const interest = d.remainingAmount * ((d.interestRate || 0) / 365);
          return { ...d, remainingAmount: d.remainingAmount + interest };
        });
        if (updatedDebts.some((d, i) => d.remainingAmount !== state.debts[i]?.remainingAmount)) {
          set({ debts: updatedDebts });
        }

        // Asset maintenance (only for non-broken assets)
        const dailyMaint = state.personalAssets.reduce((sum, a) => {
          return (a.condition ?? 100) > 10 ? sum + (a.maintenanceCostPerDay ?? 0) : sum;
        }, 0);

        // NOTE: savings interest handled separately by processDailyEconomyUpdates()
        return dailyLiving + dailySubs + dailyDebt + dailyMaint;
      },

      processDailyEconomyUpdates: () => {
        const state = get();
        let maturedFunds = 0;

        // Time deposits
        const activeDeposits = state.timeDeposits.map(td => {
          const remaining = td.daysRemaining - 1;
          if (remaining <= 0) { maturedFunds += td.amount * (1 + td.interestRate); return null; }
          return { ...td, daysRemaining: remaining };
        }).filter((td): td is TimeDeposit => td !== null);

        // Savings interest (5% APY)
        const newSavings = state.savings * (1 + 0.05 / 365);

        // Asset condition degradation
        const updatedAssets = state.personalAssets.map(asset => {
          const rate = asset.depreciationRate ?? 0.2;
          const newCond = Math.max(0, (asset.condition ?? 100) - rate);
          const newVal  = Math.round(asset.price * (newCond / 100) * 0.7);
          return { ...asset, condition: newCond, currentValue: newVal };
        });

        set({ timeDeposits: activeDeposits, savings: newSavings, personalAssets: updatedAssets });
        return maturedFunds;
      },

      getPersonalAssetBuffs: (): PersonalAssetBuffBundle => {
        const bundle: PersonalAssetBuffBundle = { ...EMPTY_ASSET_BUFF_BUNDLE };

        for (const asset of get().personalAssets) {
          const scale = conditionScale(asset.condition ?? 100);
          if (scale === 0) continue;

          const b = asset.buffs;
          if (b.skillXpMultiplier && b.skillXpMultiplier > 1)
            bundle.skillXpMultiplier *= 1 + (b.skillXpMultiplier - 1) * scale;
          // Legacy: learningBonus → blended into XP multiplier at half weight
          if (b.learningBonus && b.learningBonus > 1)
            bundle.skillXpMultiplier *= 1 + (b.learningBonus - 1) * scale * 0.5;
          // Legacy: productivityBonus → XP bonus (half weight) + project work units
          if (b.productivityBonus && b.productivityBonus > 1) {
            bundle.skillXpMultiplier *= 1 + (b.productivityBonus - 1) * scale * 0.5;
            bundle.projectContributionPerDay += Math.round(50 * (b.productivityBonus - 1) * scale);
          }
          if (b.projectContributionPerDay)
            bundle.projectContributionPerDay += b.projectContributionPerDay * scale;
          if (b.dailyHappiness)
            bundle.dailyHappiness += b.dailyHappiness * scale;
          if (b.dailyStressReduction)
            bundle.dailyStressReduction += b.dailyStressReduction * scale;
          if (b.dailyEnergyBonus)
            bundle.dailyEnergyBonus += b.dailyEnergyBonus * scale;
          if (b.livingCostReduction)
            bundle.livingCostReduction += b.livingCostReduction * scale;
          if (b.travelCostFree)
            bundle.travelCostFree = true;
        }

        // Subscriptions: productivityBonus → XP + project work; learningBonus → XP only
        for (const sub of get().subscriptions) {
          const sb = sub.buffs;
          if (sb.productivityBonus && sb.productivityBonus > 1) {
            bundle.skillXpMultiplier *= 1 + (sb.productivityBonus - 1) * 0.5;
            bundle.projectContributionPerDay += Math.round(50 * (sb.productivityBonus - 1));
          }
          if (sb.learningBonus && sb.learningBonus > 1)
            bundle.skillXpMultiplier *= 1 + (sb.learningBonus - 1) * 0.5;
        }

        return bundle;
      },

      setDaysInDebtDistress: (days) => set({ daysInDebtDistress: days }),

      resetEconomy: () => set({
        personalAssets: [], subscriptions: [], debts: [],
        lifestyle: 'Balanced' as const, livingCost: getLivingCost('Balanced'),
        savings: 0, timeDeposits: [], daysInDebtDistress: 0,
      }),

      processBankruptcy: () => {
        const state = get();
        const { usePlayerStore } = require('./playerStore');
        const { useProjectStore } = require('./projectStore');

        const playerState = usePlayerStore.getState();
        const projectState = useProjectStore.getState();

        let currentMoney = playerState.stats.money;
        let savings = state.savings;
        let timeDeposits = [...state.timeDeposits];

        // 1. Force liquidation of savings to cover negative cash
        if (currentMoney < 0 && savings > 0) {
          const deduction = Math.min(savings, Math.abs(currentMoney));
          savings -= deduction;
          currentMoney += deduction;
        }

        // 2. Force liquidation of time deposits if still negative
        if (currentMoney < 0 && timeDeposits.length > 0) {
          timeDeposits.sort((a, b) => a.amount - b.amount);
          const remainingDeposits = [];
          for (const td of timeDeposits) {
            if (currentMoney < 0) {
              currentMoney += td.amount;
            } else {
              remainingDeposits.push(td);
            }
          }
          timeDeposits = remainingDeposits;
        }

        set({ savings, timeDeposits });

        // 3. If STILL negative and daysInDebtDistress >= 3, trigger full Bankruptcy
        if (currentMoney < 0 && state.daysInDebtDistress >= 3) {
          const activeProjects = projectState.projects ? projectState.projects.filter((p: any) => p.status === 'Active') : projectState.activeProjects || [];
          
          let seizedProjectName = null;
          let projectToSeize = null;

          // Try to seize collateral project first based on current debts
          const debtsWithCollateral = state.debts.filter(d => d.collateralProjectId);
          if (debtsWithCollateral.length > 0) {
            const collateralId = debtsWithCollateral[0].collateralProjectId;
            projectToSeize = activeProjects.find((p: any) => p.id === collateralId);
          }

          if (!projectToSeize && activeProjects.length > 0) {
            // Fallback: seize highest revenue
            activeProjects.sort((a: any, b: any) => b.revenue - a.revenue);
            projectToSeize = activeProjects[0];
          }

          if (projectToSeize) {
            if (projectState.updateProject) projectState.updateProject(projectToSeize.id, { status: 'Acquired' });
            else if (projectState.archiveProject) projectState.archiveProject(projectToSeize.id); // fallback
            
            seizedProjectName = projectToSeize.customName || projectToSeize.templateId;
            set({ debts: [] });
            currentMoney = 0; 
          } else {
            // Liquidate personal assets
            const assets = [...state.personalAssets];
            for (const asset of assets) {
              if (currentMoney < 0) {
                currentMoney += asset.currentValue * 0.5;
                set((s) => ({ personalAssets: s.personalAssets.filter(a => a.id !== asset.id) }));
              }
            }
            if (currentMoney < 0) {
               set({ debts: [] });
               currentMoney = 0;
            }
          }

          usePlayerStore.setState((s: any) => ({
            stats: {
              ...s.stats,
              money: currentMoney,
              reputation: Math.max(0, s.stats.reputation - 30),
              stress: 100,
              happiness: 0
            }
          }));
          set({ lifestyle: 'Frugal', daysInDebtDistress: 0 });
          
        } else {
          usePlayerStore.setState((s: any) => ({
            stats: { ...s.stats, money: currentMoney }
          }));
        }
      }
    }),
    { name: 'economy-storage' }
  )
);
