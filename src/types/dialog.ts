// ─── NPC Emotional State ──────────────────────────────────────────────────────
// Rich emotional state per NPC. Accumulates over time — does NOT reset per day.
// Drives dialog availability, tone, and branching behavior.

export type NpcMoodState =
  | 'happy'
  | 'neutral'
  | 'stressed'
  | 'angry'
  | 'excited'
  | 'suspicious'
  | 'sad'
  | 'affectionate'
  | 'betrayed'
  | 'hopeful'
  | 'nervous'
  | 'confident'
  | 'disappointed'
  | 'impressed'
  | 'relieved'
  | 'curious'
  | 'moved'
  | 'unsure';

export type NpcEnergyLevel = 'high' | 'medium' | 'low';

export interface NpcEmotionalState {
  mood: NpcMoodState;
  energy: NpcEnergyLevel;
  // 0–100: willingness to share personal information
  openness: number;
  // 0–100: commitment to the player's interests
  loyalty: number;
  // 0–100: internal pressure — high stress affects tone and dialog length
  stress: number;
  // 0–100: how aggressively NPC pursues their own goals
  ambition: number;
  // What's currently on their mind (shown as a subtle hint chip in UI)
  currentConcern?: string;
}

export const DEFAULT_EMOTIONAL_STATE: NpcEmotionalState = {
  mood: 'neutral',
  energy: 'medium',
  openness: 40,
  loyalty: 30,
  stress: 20,
  ambition: 50,
};

// Mood display helpers
export const MOOD_EMOJI: Record<NpcMoodState, string> = {
  happy:         '😊',
  neutral:       '😐',
  stressed:      '😰',
  angry:         '😡',
  excited:       '🤩',
  suspicious:    '🤨',
  sad:           '😞',
  affectionate:  '🥰',
  betrayed:      '😤',
  hopeful:       '🌱',
  nervous:       '😬',
  confident:     '😎',
  disappointed:  '😔',
  impressed:     '😮',
  relieved:      '😌',
  curious:       '🤔',
  moved:         '🥹',
  unsure:        '😶',
};

export const MOOD_COLOR: Record<NpcMoodState, string> = {
  happy:         'text-yellow-400',
  neutral:       'text-zinc-400',
  stressed:      'text-orange-400',
  angry:         'text-red-500',
  excited:       'text-pink-400',
  suspicious:    'text-amber-400',
  sad:           'text-blue-400',
  affectionate:  'text-rose-400',
  betrayed:      'text-red-600',
  hopeful:       'text-emerald-400',
  nervous:       'text-yellow-300',
  confident:     'text-cyan-400',
  disappointed:  'text-zinc-500',
  impressed:     'text-violet-400',
  relieved:      'text-teal-400',
  curious:       'text-sky-400',
  moved:         'text-purple-300',
  unsure:        'text-zinc-500',
};

// ─── Dialog Condition ─────────────────────────────────────────────────────────

export type DialogConditionType =
  | 'relationship'      // NPC relationshipPoints
  | 'npcMood'           // NPC current mood string
  | 'npcStress'         // NPC stress 0-100
  | 'npcLoyalty'        // NPC loyalty 0-100
  | 'npcOpenness'       // NPC openness 0-100
  | 'playerSkill'       // player skill level (needs skillId)
  | 'playerMoney'       // player money
  | 'playerStress'      // player stress stat
  | 'playerReputation'  // player reputation
  | 'isHired'           // NPC is currently hired
  | 'memoryFlag'        // a named flag exists on NPC (needs flag)
  | 'dayMin'            // current day >= value
  | 'dayMax'            // current day <= value
  | 'hasSecret'         // secret has been unlocked (needs secretId)
  | 'wealthTier';       // NPC wealth tier string

export type ConditionOperator = '>=' | '<=' | '==' | '!=' | '>' | '<';

export interface DialogCondition {
  type: DialogConditionType;
  skillId?: string;    // for 'playerSkill'
  flag?: string;       // for 'memoryFlag'
  secretId?: string;   // for 'hasSecret'
  op: ConditionOperator;
  value: number | string | boolean;
  // Compound conditions (evaluated after the base type check):
  and?: DialogCondition[];
  or?: DialogCondition[];
}

// ─── Dialog Consequence ───────────────────────────────────────────────────────

export type DialogConsequenceType =
  | 'modifyRelationship'   // +/- NPC relationship points
  | 'setMood'              // set NPC mood to a specific value
  | 'modifyNpcStress'      // +/- NPC stress
  | 'modifyNpcLoyalty'     // +/- NPC loyalty
  | 'modifyNpcOpenness'    // +/- NPC openness
  | 'gainSkillXp'          // player gains skill XP (needs skillId)
  | 'unlockSecret'         // reveal a specific NPC secret (needs secretId)
  | 'setMemoryFlag'        // write a named flag on NPC (needs flag + value)
  | 'scheduleDialog'       // queue another dialog tree (needs dialogId + daysFromNow)
  | 'triggerEvent'         // schedule a future event by ID
  | 'modifyPlayerMoney'    // +/- player money
  | 'modifyPlayerEnergy'   // +/- player energy
  | 'modifyPlayerStress'   // +/- player stress stat
  | 'modifyPlayerHappiness'// +/- player happiness
  | 'modifyNpcWealth'      // +/- NPC wealth amount
  | 'npcGrantRaise'        // grant NPC their requested raise (partial: 0–1 fraction of request)
  | 'npcDenyRaise'         // deny NPC raise, lowers loyalty
  | 'npcClearQuit';        // NPC stays — clears quit notice, boosts loyalty

export interface DialogConsequence {
  type: DialogConsequenceType;
  // For numeric delta consequences:
  delta?: number;
  // For set-value consequences (setMood, setMemoryFlag):
  value?: string | number | boolean;
  // For gainSkillXp:
  skillId?: string;
  // For unlockSecret:
  secretId?: string;
  // For setMemoryFlag:
  flag?: string;
  // For scheduleDialog:
  dialogId?: string;
  daysFromNow?: number;
  // For triggerEvent:
  eventId?: string;
  // For npcGrantRaise (partial raise: 0.5 = half the requested amount):
  npcId?: string;
  partial?: number;
}

// ─── Dialog Node ──────────────────────────────────────────────────────────────

export type DialogSpeaker = 'npc' | 'player' | 'narrator';

export interface DialogNode {
  id: string;
  speaker: DialogSpeaker;
  // Supports {playerName} and {npcName} substitution at render time
  text: string;
  // NPC's visible emotion when delivering this line
  emotion?: NpcMoodState;

  // Exactly one of: next (auto-advance), choices (player picks), or isEnd (terminate)
  next?: string;
  choices?: DialogChoice[];
  isEnd?: boolean;

  // Consequences that fire when this node is SHOWN (before any choice)
  onShowConsequences?: DialogConsequence[];
}

// ─── Dialog Choice ────────────────────────────────────────────────────────────

export interface DialogChoice {
  id: string;
  // What the player says / does
  text: string;
  // Optional italic hint e.g. "[Lie]", "[Aggressive]", "[Skill Check: Leadership ≥ 3]"
  subtext?: string;

  // If defined, only visible/active when this condition passes
  condition?: DialogCondition;
  // If true and condition fails: show the choice greyed-out instead of hiding it
  showIfFailed?: boolean;

  // Node to jump to after this choice is selected
  next: string;

  // Consequences applied when this choice is selected
  consequences?: DialogConsequence[];
}

// ─── Dialog Trigger ───────────────────────────────────────────────────────────

export interface DialogAutoTrigger {
  type: 'auto';
  // Chance per game day (0–1). Use 1.0 for "fires immediately when conditions met"
  probabilityPerDay: number;
  // All conditions must pass for the roll to happen
  conditions?: DialogCondition[];
}

export interface DialogManualTrigger {
  type: 'manual';
  // Button label shown in NPC panel e.g. "Ask about unit tests"
  label: string;
  conditions?: DialogCondition[];
}

export type DialogTrigger = DialogAutoTrigger | DialogManualTrigger;

// ─── Dialog Tree ──────────────────────────────────────────────────────────────

export interface DialogTree {
  id: string;
  npcId: string;
  // Human-readable label (dev-facing, not shown in UI)
  title: string;

  trigger: DialogTrigger;
  // Never fires again once completed
  oneTimeOnly?: boolean;
  // Minimum days between completions (ignored if oneTimeOnly)
  cooldownDays?: number;

  entryNodeId: string;
  nodes: Record<string, DialogNode>;
}

// ─── Runtime Active Dialog ────────────────────────────────────────────────────

export interface ActiveDialog {
  treeId: string;
  npcId: string;
  currentNodeId: string;
  // Ordered list of node IDs visited so far (for memory context)
  visitedNodes: string[];
  // Choices made: nodeId → choiceId
  choicesMade: Record<string, string>;
  startedDay: number;
}

// ─── Pending / Scheduled Dialog ───────────────────────────────────────────────

export interface PendingDialog {
  treeId: string;
  npcId: string;
  // Day on which this dialog should be presented
  scheduledDay: number;
}

// ─── Dialog History Entry ─────────────────────────────────────────────────────

export interface DialogHistoryEntry {
  treeId: string;
  npcId: string;
  completedDay: number;
  choicesMade: Record<string, string>;
}

// ─── Consequence Flash (UI only) ─────────────────────────────────────────────
// Populated by the dialog UI after applying consequences, shown as floating labels

export interface ConsequenceFlash {
  id: string;
  label: string;   // e.g. "+10 Relationship", "+15 XP Leadership"
  color: string;   // Tailwind text class e.g. "text-emerald-400"
}
