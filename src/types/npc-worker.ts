// ─── Worker NPC Personality ───────────────────────────────────────────────────
// Traits affect dialog tone, secret unlock conditions, and behavioral events.
// Each NPC has 1–2 traits defined in NPC_WORKERS (types/hiring.ts).

export type NpcPersonalityTrait =
  | 'analytical'   // data-driven, methodical, slow to trust
  | 'ambitious'    // driven, wants more — may demand equity or leave for a better offer
  | 'charming'     // socially skilled — disarms quickly, potential to manipulate
  | 'creative'     // unconventional thinking, surprise ideas
  | 'greedy'       // money-first — responds strongly to financial incentives
  | 'idealistic'   // mission-driven — reacts badly to unethical player decisions
  | 'introverted'  // keeps to self, may ghost, loyal if respected
  | 'kind'         // generous by default — may offer help or money unprompted
  | 'loyal'        // high retention, rare to leave, but deeply hurt if betrayed
  | 'mysterious'   // hides things — secrets are harder and slower to unlock
  | 'rebellious'   // challenges norms, unpredictable ethics
  | 'volatile';    // mood swings — reactions amplified in both directions

// ─── NPC Specialization ───────────────────────────────────────────────────────
// Core domain. Affects best-fit job roles and shown as a badge in interview UI.

export type NpcSpecialization =
  | 'full_stack'
  | 'frontend'
  | 'backend'
  | 'devops'
  | 'ui_ux'
  | 'growth_marketing'
  | 'community'
  | 'content_creation'
  | 'product'
  | 'security'
  | 'data_analytics';

export const SPECIALIZATION_LABELS: Record<NpcSpecialization, string> = {
  full_stack:       'Full Stack',
  frontend:         'Frontend',
  backend:          'Backend',
  devops:           'DevOps',
  ui_ux:            'UI/UX',
  growth_marketing: 'Growth',
  community:        'Community',
  content_creation: 'Content',
  product:          'Product',
  security:         'Security',
  data_analytics:   'Analytics',
};

export const TRAIT_LABELS: Record<NpcPersonalityTrait, string> = {
  analytical:  'Analytical',
  ambitious:   'Ambitious',
  charming:    'Charming',
  creative:    'Creative',
  greedy:      'Greedy',
  idealistic:  'Idealistic',
  introverted: 'Introverted',
  kind:        'Kind',
  loyal:       'Loyal',
  mysterious:  'Mysterious',
  rebellious:  'Rebellious',
  volatile:    'Volatile',
};

export const TRAIT_COLORS: Record<NpcPersonalityTrait, string> = {
  analytical:  'text-blue-400 bg-blue-500/10 border-blue-500/20',
  ambitious:   'text-orange-400 bg-orange-500/10 border-orange-500/20',
  charming:    'text-pink-400 bg-pink-500/10 border-pink-500/20',
  creative:    'text-violet-400 bg-violet-500/10 border-violet-500/20',
  greedy:      'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  idealistic:  'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  introverted: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20',
  kind:        'text-teal-400 bg-teal-500/10 border-teal-500/20',
  loyal:       'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  mysterious:  'text-purple-400 bg-purple-500/10 border-purple-500/20',
  rebellious:  'text-red-400 bg-red-500/10 border-red-500/20',
  volatile:    'text-rose-400 bg-rose-500/10 border-rose-500/20',
};

// ─── NPC Wealth ───────────────────────────────────────────────────────────────
// Starting wealth tier + dollar amount per NPC.
// Runtime wealth changes as gameplay progresses (stored in npcWorkerStore).

export type NpcWealthTier = 'broke' | 'struggling' | 'comfortable' | 'wealthy' | 'rich';

export const WEALTH_TIER_LABELS: Record<NpcWealthTier, string> = {
  broke:       'Broke',
  struggling:  'Struggling',
  comfortable: 'Comfortable',
  wealthy:     'Wealthy',
  rich:        'Rich',
};

export const WEALTH_TIER_COLORS: Record<NpcWealthTier, string> = {
  broke:       'text-red-400',
  struggling:  'text-orange-400',
  comfortable: 'text-yellow-400',
  wealthy:     'text-emerald-400',
  rich:        'text-cyan-400',
};

export function wealthToTier(amount: number): NpcWealthTier {
  if (amount < 1_000)   return 'broke';
  if (amount < 5_000)   return 'struggling';
  if (amount < 20_000)  return 'comfortable';
  if (amount < 100_000) return 'wealthy';
  return 'rich';
}

// ─── NPC Secrets ─────────────────────────────────────────────────────────────
// Potential events locked behind relationship points / time / conditions.
// Defined statically per NPC in NPC_WORKERS.
// Trigger logic will be implemented in a future NPC event system.

export type NpcSecretType = 'positive' | 'negative' | 'neutral';

export interface NpcSecret {
  id: string;
  title: string;
  type: NpcSecretType;
  // Dev-facing: when/how this triggers
  triggerHint: string;
  // Player-facing: text shown in UI when secret unlocks
  revealText: string;
}

// ─── NPC Memory ───────────────────────────────────────────────────────────────
// Every NPC–player interaction is appended here.
// This drives NPC "feelings" and conditions for secret unlocks.

export type NpcInteractionType =
  | 'interviewed'      // player ran an interview
  | 'hired'            // player hired them
  | 'rejected'         // player passed on them
  | 'fired'            // player fired them from a project
  | 'dialog'           // player had a conversation (future)
  | 'secret_unlocked'  // a secret event triggered
  | 'money_received'   // NPC gave money to player
  | 'money_given'      // player gave money to NPC
  | 'gift_received'    // NPC gave a non-monetary gift
  | 'conflict'         // negative event / disagreement
  | 'helped_player'    // NPC did something spontaneously helpful
  | 'betrayed_player'; // NPC did something spontaneously harmful

export interface NpcMemoryEntry {
  day: number;
  type: NpcInteractionType;
  note: string;                       // human-readable (e.g. "Hired as Frontend Dev on DeFi Dash")
  metadata?: Record<string, unknown>; // projectId, amount, rating, etc.
}

// ─── NPC Runtime State ────────────────────────────────────────────────────────
// Per-NPC dynamic state, persisted in npcWorkerStore.
// Static data (name, personality, secrets list) stays in NPC_WORKERS.
// Emotional state is cumulative — does NOT reset between game days.

export interface NpcWorkerRuntimeState {
  npcId: string;

  wealth: number;
  wealthTier: NpcWealthTier;

  // Relationship with player: 0 = stranger, 100 = very close
  relationshipPoints: number;

  // IDs of secrets already revealed to the player
  unlockedSecrets: string[];

  // Full interaction log with this NPC
  memory: NpcMemoryEntry[];

  // Employment state
  isHired: boolean;
  hiredProjectId?: string;

  // Rejection cooldown — NPC can re-apply 5 game days after rejection
  lastRejectedDay?: number;

  // Rich emotional state — accumulates across all interactions
  // Imported inline to avoid circular dependency with dialog.ts
  emotionalState: {
    mood: string;          // NpcMoodState
    energy: string;        // NpcEnergyLevel
    openness: number;      // 0-100
    loyalty: number;       // 0-100
    stress: number;        // 0-100
    ambition: number;      // 0-100
    currentConcern?: string;
  };

  // Named boolean/number/string flags set during dialog consequences.
  // Used by future dialog conditions: e.g. ryan_knows_player_struggling = true
  memoryFlags: Record<string, boolean | number | string>;

  // Dialog tree IDs that are queued to auto-trigger for this NPC
  scheduledDialogIds: string[];

  // ── NPC Agency ────────────────────────────────────────────────────────────
  currentSalary?: number;   // per game-day; initialized on hire, updated on raise
  lastRaisedDay?: number;   // last day the player granted a raise

  // Active raise request — NPC asked for more money
  raiseRequest?: {
    requestedAmount: number;  // new daily salary requested
    dayRequested: number;
    expiresDay: number;       // auto-dismisses if player ignores (no penalty, just lowers loyalty)
  };

  // Quit notice — NPC is about to leave
  quitNotice?: {
    reason: 'underpaid' | 'overworked' | 'better_offer' | 'unhappy';
    dayNoticed: number;
    expiresDay: number;       // auto-fires dismissal if player doesn't convince them
  };
}
