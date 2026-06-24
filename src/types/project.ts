import { LocalizedString } from "./i18n";

export type ProjectCategory = 'Startup' | 'Community' | 'Creator' | 'Media' | 'Open Source';

export type ProjectStage = 'Idea' | 'Research' | 'Build' | 'Launch' | 'Operate' | 'Scale' | 'Mature' | 'Legacy';

export type ProjectStatus = 'Active' | 'Paused' | 'Inactive' | 'Failed' | 'Acquired' | 'Closed' | 'Archived';

export type DailyActionId = 'social_media' | 'create_event' | 'email_marketing' | 'find_investors' | 'improve_product';

export interface DailyActionDef {
  id: DailyActionId;
  label: string;
  energyCost: number;
  description: string;
}

export const DAILY_ACTIONS: DailyActionDef[] = [
  { id: 'social_media',    label: 'Post on Social Media', energyCost: 10, description: '+Users  +Reputation' },
  { id: 'create_event',    label: 'Create Event',         energyCost: 20, description: '+Users  +Community' },
  { id: 'email_marketing', label: 'Email Marketing',      energyCost: 15, description: '+Revenue  +Users' },
  { id: 'find_investors',  label: 'Find Investors',       energyCost: 30, description: '+Funding chance' },
  { id: 'improve_product', label: 'Improve Product',      energyCost: 20, description: '+Health  +Quality' },
];

export type IncidentType = 'user_complaint' | 'cyber_attack' | 'server_outage' | 'data_leak' | 'bad_review';
export type IncidentSeverity = 'low' | 'medium' | 'high';

export interface ProjectIncident {
  id: string;
  type: IncidentType;
  severity: IncidentSeverity;
  title: string;
  description: string;
  maxDays: number;       // days before auto-penalty
  daysAlive: number;     // incremented each game day
  energyCost: number;    // energy to resolve
  resolved: boolean;
  penaltyApplied: boolean;
}

export interface ProjectTeamMember {
  id: string;
  npcId?: string;  // set for Human members — links to NpcWorkerRuntimeState
  role: string;
  costPerDay: number;
  contributionPerDay: number;
  type: 'Human' | 'AI';
  name?: string;
  avatar?: string;
}

export interface ProjectTemplate {
  id: string;
  name: LocalizedString;
  category: ProjectCategory;
  description: LocalizedString;
  baseDifficulty: number; // 1-10, difficulty 7 = ~14 days solo to launch
  baseMarketDemand: number; // 0-100
}

export interface Project {
  id: string;
  templateId: string;
  customName?: string;

  category: ProjectCategory;
  stage: ProjectStage;
  status: ProjectStatus;

  progress: number; // 0-100 build progress
  health: number;   // 0-100
  reputation: number;

  revenue: number;       // cumulative total earned (display only)
  revenuePerDay: number; // current daily rate — used by companyStore for valuation/stage
  users: number;
  dailyCost: number;

  team: ProjectTeamMember[];

  workRequired: number;  // baseDifficulty * 100
  workCompleted: number;

  // actionId → last day performed (cooldown: once per day)
  dailyActions: Partial<Record<DailyActionId, number>>;

  incidents: ProjectIncident[];

  viralUntilDay?: number;
  fundedUntilDay?: number;
  isMarketed?: boolean;
  isIPO?: boolean;

  createdAt: number;
  launchedAt?: number;
}
