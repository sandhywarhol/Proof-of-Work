import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  FundingStage, CollapseStage,
  FUNDING_STAGE_CONFIG, FUNDING_STAGE_ORDER, COLLAPSE_STAGE_INFO, COLLAPSE_ESCALATION_DAYS,
} from '@/types/company';
import { Project } from '@/types/project';
import { PlayerStats } from '@/store/playerStore';
import { calcDailyRevenue } from '@/store/projectStore';

// ─── Store Interface ──────────────────────────────────────────────────────────

export interface CompanyStore {
  // Stage & valuation
  fundingStage: FundingStage;
  valuation: number;
  investorConfidence: number;   // 0-100

  // Collapse tracking
  collapseStage: CollapseStage;
  collapseDaysAtStage: number;  // consecutive days at current stage

  // Win/lose flags
  ipoAvailable: boolean;
  gameOver: boolean;
  gameWon: boolean;
  exitValuation: number | null;
  exitDay: number | null;
  gameOverDay: number | null;

  // Milestone tracking (for valuation + UI)
  launchedProjectIds: string[];      // deduplicated
  peakDailyRevenue: number;
  totalRevenueAllTime: number;

  // Daily computed values (updated each processDailyCompanyUpdate call)
  currentDailyRevenue: number;
  currentTeamSize: number;

  // Actions
  processDailyCompanyUpdate: (
    day: number,
    stats: PlayerStats,
    projects: Project[],
  ) => void;
  triggerExit: (exitValuation: number, day: number) => void;
  resetCompany: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calcValuation(
  dailyRevenue: number,
  reputation: number,
  teamSize: number,
  launchedCount: number,
  stage: FundingStage,
): number {
  const cfg = FUNDING_STAGE_CONFIG[stage];
  const revenueBase = dailyRevenue * 30 * cfg.revenueMultiple;
  const repBonus    = reputation * 500;
  const teamBonus   = teamSize * 2000;
  const launchBonus = launchedCount * 5000;
  return Math.round(revenueBase + repBonus + teamBonus + launchBonus);
}

function nextFundingStage(current: FundingStage): FundingStage | null {
  const idx = FUNDING_STAGE_ORDER.indexOf(current);
  if (idx < 0 || idx >= FUNDING_STAGE_ORDER.length - 1) return null;
  return FUNDING_STAGE_ORDER[idx + 1];
}

function checkStageRequirements(
  stage: FundingStage,
  reputation: number,
  dailyRevenue: number,
  launchedCount: number,
  teamSize: number,
): boolean {
  const cfg = FUNDING_STAGE_CONFIG[stage];
  return (
    reputation    >= cfg.reputationReq       &&
    dailyRevenue  >= cfg.dailyRevenueReq     &&
    launchedCount >= cfg.launchedProjectsReq &&
    teamSize      >= cfg.teamSizeReq
  );
}

function calcCollapseStage(
  money: number,
  reputation: number,
  daysInDebtDistress: number,
): { trigger: boolean; reason: string } {
  if (daysInDebtDistress >= 3 || reputation < 5) {
    return { trigger: true, reason: reputation < 5 ? 'reputation_zero' : 'debt_crisis' };
  }
  if (money < 0 || reputation < 15) {
    return { trigger: true, reason: reputation < 15 ? 'low_reputation' : 'negative_cash' };
  }
  return { trigger: false, reason: '' };
}

// ─── Store ────────────────────────────────────────────────────────────────────

const INITIAL_STATE = {
  fundingStage:          'bootstrap' as FundingStage,
  valuation:             0,
  investorConfidence:    60,
  collapseStage:         0 as CollapseStage,
  collapseDaysAtStage:   0,
  ipoAvailable:          false,
  gameOver:              false,
  gameWon:               false,
  exitValuation:         null,
  exitDay:               null,
  gameOverDay:           null,
  launchedProjectIds:    [] as string[],
  peakDailyRevenue:      0,
  totalRevenueAllTime:   0,
  currentDailyRevenue:   0,
  currentTeamSize:       0,
};

export const useCompanyStore = create<CompanyStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      processDailyCompanyUpdate: (day, stats, projects) => {
        const state = get();
        if (state.gameOver || state.gameWon) return;

        // ── 1. Aggregate live metrics ──────────────────────────────────────
        const activeProjects = projects.filter(
          p => ['Operate', 'Scale', 'Mature', 'Legacy'].includes(p.stage) && p.status === 'Active'
        );
        // Use current daily rate (not cumulative p.revenue) via the same formula as projectStore
        const dailyRevenue = activeProjects.reduce(
          (s, p) => s + (p.revenuePerDay ?? calcDailyRevenue(p.users, p.reputation, p.category)),
          0
        );
        const teamSize      = projects.reduce((s, p) => s + p.team.filter(m => m.type === 'Human').length, 0);

        // Track newly launched projects
        const justLaunched  = projects
          .filter(p => p.launchedAt !== undefined && !state.launchedProjectIds.includes(p.id))
          .map(p => p.id);
        const allLaunched   = [...state.launchedProjectIds, ...justLaunched];
        const launchedCount = allLaunched.length;

        const newPeakRevenue = Math.max(state.peakDailyRevenue, dailyRevenue);
        const newTotalRevenue = state.totalRevenueAllTime + dailyRevenue;

        // ── 2. Valuation ────────────────────────────────────────────────────
        const newValuation = calcValuation(
          dailyRevenue, stats.reputation, teamSize, launchedCount, state.fundingStage
        );

        // ── 3. Funding stage auto-promotion ─────────────────────────────────
        let newStage = state.fundingStage;
        if (newStage !== 'exited') {
          const candidate = nextFundingStage(newStage);
          if (candidate && candidate !== 'exited') {
            if (checkStageRequirements(candidate, stats.reputation, dailyRevenue, launchedCount, teamSize)) {
              newStage = candidate;
            }
          }
        }

        // ── 4. IPO availability ─────────────────────────────────────────────
        const ipoAvailable =
          (newStage === 'ipo_ready' || newStage === 'series_b') &&
          checkStageRequirements('ipo_ready', stats.reputation, dailyRevenue, launchedCount, teamSize);

        // ── 5. Collapse stage ───────────────────────────────────────────────
        // Import daysInDebtDistress from economyStore lazily to avoid circular import
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { useEconomyStore } = require('./economyStore');
        const daysInDebt = useEconomyStore.getState().daysInDebtDistress ?? 0;

        const { trigger, reason } = calcCollapseStage(stats.money, stats.reputation, daysInDebt);

        let newCollapseStage = state.collapseStage;
        let newCollapseDays  = state.collapseDaysAtStage + 1;

        if (!trigger && state.collapseStage > 0) {
          // Recovery — drop one stage if healthy for 3 consecutive days
          if (state.collapseDaysAtStage <= -3) {
            newCollapseStage = Math.max(0, state.collapseStage - 1) as CollapseStage;
            newCollapseDays  = 0;
          } else {
            newCollapseDays = state.collapseDaysAtStage - 1; // counting down toward recovery
          }
        } else if (trigger) {
          const escalationDays = COLLAPSE_ESCALATION_DAYS[state.collapseStage];
          if (newCollapseDays >= escalationDays && state.collapseStage < 4) {
            newCollapseStage = (state.collapseStage + 1) as CollapseStage;
            newCollapseDays  = 0;
          }
        } else {
          newCollapseDays = 0; // healthy — reset counter
        }

        // ── 6. Investor confidence (boosted by team mood) ────────────────────
        const collapseInfo = COLLAPSE_STAGE_INFO[newCollapseStage];
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { useNpcWorkerStore } = require('./npcWorkerStore');
        const teamMood = useNpcWorkerStore.getState().getTeamMoodScore() as number;
        let newConfidence = state.investorConfidence;
        if (newCollapseStage >= 2) {
          newConfidence = Math.max(0, newConfidence - 3);
        } else if (dailyRevenue > 0 && stats.reputation > 40) {
          newConfidence = Math.min(100, newConfidence + 1);
        }
        // Team mood bonus: very happy team (+1 confidence), unhappy team (-2)
        if (teamMood >= 80) newConfidence = Math.min(100, newConfidence + 1);
        else if (teamMood < 40) newConfidence = Math.max(0, newConfidence - 2);

        // ── 7. NPC morale drain from collapse ───────────────────────────────
        if (collapseInfo.npcMoraleDrainPerDay > 0) {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const { useNpcWorkerStore } = require('./npcWorkerStore');
          const npcStore = useNpcWorkerStore.getState();
          Object.entries(npcStore.states as Record<string, { isHired: boolean }>).forEach(([npcId, s]) => {
            if (s.isHired) {
              npcStore.modifyEmotionalStat(npcId, 'loyalty', -collapseInfo.npcMoraleDrainPerDay);
            }
          });
        }

        // ── 8. Game over check ──────────────────────────────────────────────
        const gameOver = newCollapseStage === 4 &&
          newCollapseDays >= COLLAPSE_ESCALATION_DAYS[4];

        set({
          fundingStage:        newStage,
          valuation:           newValuation,
          investorConfidence:  newConfidence,
          collapseStage:       newCollapseStage,
          collapseDaysAtStage: newCollapseDays,
          ipoAvailable,
          launchedProjectIds:  allLaunched,
          peakDailyRevenue:    newPeakRevenue,
          totalRevenueAllTime: newTotalRevenue,
          currentDailyRevenue: dailyRevenue,
          currentTeamSize:     teamSize,
          ...(gameOver ? { gameOver: true, gameOverDay: day } : {}),
          ...(reason === 'reputation_zero' || state.collapseStage === 4
            ? {} // let terminal countdown handle game over
            : {}),
        });
      },

      triggerExit: (exitValuation, day) => {
        set({ gameWon: true, exitValuation, exitDay: day, fundingStage: 'exited' });
      },

      resetCompany: () => set(INITIAL_STATE),
    }),
    { name: 'company-storage' }
  )
);
