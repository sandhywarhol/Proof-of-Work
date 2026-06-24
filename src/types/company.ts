export type FundingStage =
  | 'bootstrap'   // day 1 — solo, no external money
  | 'seed'        // 1 launched project
  | 'series_a'    // reputation 40+ + daily revenue 100+
  | 'series_b'    // reputation 60+ + daily revenue 500+ + 3 launched
  | 'ipo_ready'   // reputation 75+ + daily revenue 2000+ + 5 launched + team 5+
  | 'exited';     // IPO or acquisition completed → game won

// 0 = healthy, ascending = worse
export type CollapseStage = 0 | 1 | 2 | 3 | 4;

export interface FundingStageConfig {
  id: FundingStage;
  label: string;
  reputationReq: number;
  dailyRevenueReq: number;
  launchedProjectsReq: number;
  teamSizeReq: number;
  maxProjects: number;
  maxTeamSize: number;
  revenueMultiple: number; // for valuation calc
}

export const FUNDING_STAGE_CONFIG: Record<FundingStage, FundingStageConfig> = {
  bootstrap: {
    id: 'bootstrap', label: 'Bootstrap',
    reputationReq: 0, dailyRevenueReq: 0, launchedProjectsReq: 0, teamSizeReq: 0,
    maxProjects: 2, maxTeamSize: 2, revenueMultiple: 3,
  },
  seed: {
    id: 'seed', label: 'Seed',
    // Trigger: just launch your first project
    reputationReq: 5, dailyRevenueReq: 0, launchedProjectsReq: 1, teamSizeReq: 0,
    maxProjects: 3, maxTeamSize: 4, revenueMultiple: 5,
  },
  series_a: {
    id: 'series_a', label: 'Series A',
    // Trigger: 2 launched projects, $40/day revenue, rep 35
    // Achievable: 2 Startup projects × ~150 users × $0.08 × 1.5 = $36/day + rep $17 = $53/day
    reputationReq: 35, dailyRevenueReq: 40, launchedProjectsReq: 2, teamSizeReq: 0,
    maxProjects: 5, maxTeamSize: 8, revenueMultiple: 10,
  },
  series_b: {
    id: 'series_b', label: 'Series B',
    // Trigger: 3 launched projects, $200/day revenue, rep 55, team 2+
    // Achievable: 3 projects × 500 users × $0.08 × 1.3avg = $156/day + rep $27 = $183/day
    reputationReq: 55, dailyRevenueReq: 200, launchedProjectsReq: 3, teamSizeReq: 2,
    maxProjects: 8, maxTeamSize: 15, revenueMultiple: 15,
  },
  ipo_ready: {
    id: 'ipo_ready', label: 'IPO Ready',
    // Trigger: 5 launched projects, $800/day revenue, rep 70, team 5+
    // Achievable: 5 projects × 1500 users × $0.08 × 1.2avg = $720/day + rep $35 = $755/day (viral needed)
    reputationReq: 70, dailyRevenueReq: 800, launchedProjectsReq: 5, teamSizeReq: 5,
    maxProjects: 99, maxTeamSize: 99, revenueMultiple: 20,
  },
  exited: {
    id: 'exited', label: 'Exited',
    reputationReq: 0, dailyRevenueReq: 0, launchedProjectsReq: 0, teamSizeReq: 0,
    maxProjects: 99, maxTeamSize: 99, revenueMultiple: 20,
  },
};

export const FUNDING_STAGE_ORDER: FundingStage[] = [
  'bootstrap', 'seed', 'series_a', 'series_b', 'ipo_ready', 'exited',
];

// Days at collapse stage before escalating to the next
export const COLLAPSE_ESCALATION_DAYS: Record<CollapseStage, number> = {
  0: Infinity,
  1: 7,   // warning for 7 days → stress
  2: 7,   // stress for 7 days → crisis
  3: 7,   // crisis for 7 days → terminal
  4: 14,  // terminal for 14 days → game over
};

export interface CollapseStageInfo {
  stage: CollapseStage;
  label: string;
  color: string;
  costMultiplier: number;
  projectProgressPenalty: number; // fraction subtracted from daily work (0 = none)
  npcMoraleDrainPerDay: number;   // loyalty points lost per day for all hired NPCs
  npcQuitRateMultiplier: number;
}

export const COLLAPSE_STAGE_INFO: Record<CollapseStage, CollapseStageInfo> = {
  0: { stage: 0, label: 'Healthy',  color: 'emerald', costMultiplier: 1.0,  projectProgressPenalty: 0,    npcMoraleDrainPerDay: 0,  npcQuitRateMultiplier: 1.0 },
  1: { stage: 1, label: 'Warning',  color: 'yellow',  costMultiplier: 1.0,  projectProgressPenalty: 0,    npcMoraleDrainPerDay: 0,  npcQuitRateMultiplier: 1.0 },
  2: { stage: 2, label: 'Stressed', color: 'amber',   costMultiplier: 1.1,  projectProgressPenalty: 0,    npcMoraleDrainPerDay: 3,  npcQuitRateMultiplier: 1.5 },
  3: { stage: 3, label: 'Crisis',   color: 'red',     costMultiplier: 1.25, projectProgressPenalty: 0.25, npcMoraleDrainPerDay: 6,  npcQuitRateMultiplier: 2.0 },
  4: { stage: 4, label: 'Terminal', color: 'red',     costMultiplier: 1.5,  projectProgressPenalty: 0.5,  npcMoraleDrainPerDay: 12, npcQuitRateMultiplier: 3.0 },
};
