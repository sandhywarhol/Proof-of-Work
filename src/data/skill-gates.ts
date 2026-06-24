import { PlayerSkill } from '@/types/skills';

// ─── Capability bag ───────────────────────────────────────────────────────────
// Everything a player can do / how well, derived purely from skill levels.
// All systems read from this object — add new capabilities here, not inline.

export interface SkillGateCapabilities {
  // Hiring — bonus slots on top of funding-stage cap
  teamSizeBonus: number;         // sk_leadership  : +1 per 20 levels, max +4

  // Projects — bonus active projects on top of funding-stage cap
  activeProjectBonus: number;    // sk_entrepreneurship: +1 per 35 levels, max +2

  // Investor pitch — flat accuracy bonus added before roll (%)
  pitchAccuracyBonus: number;    // sk_public_speaking + sk_fundraising, max +20

  // Daily stress relief — added to advanceDay stress reduction
  dailyStressBonus: number;      // sk_stress_management: up to +5/day

  // XP multiplier — applied in gainSkillXp
  xpMultiplier: number;          // sk_learning: 1.0 → 1.5×

  // Energy efficiency — fraction of energy costs saved (0 = none, 0.15 = 15% off)
  energySavingFraction: number;  // sk_productivity: up to 0.15

  // Salary negotiation — fraction discount on NPC starting salary offers
  salaryDiscountFraction: number; // sk_negotiation: up to 0.20

  // Unlocks (boolean)
  canNegotiateRaise: boolean;    // sk_negotiation ≥ 30
  canAccessBankLoan: boolean;    // sk_accounting ≥ 25
  ipoSkillMet: boolean;          // sk_fundraising ≥ 50 (soft gate on IPO)
}

function lvl(skills: Record<string, PlayerSkill>, id: string): number {
  return skills[id]?.level ?? 0;
}

export function getSkillGateCapabilities(
  skills: Record<string, PlayerSkill>,
): SkillGateCapabilities {
  const leadership     = lvl(skills, 'sk_leadership');
  const entrepreneurship = lvl(skills, 'sk_entrepreneurship');
  const publicSpeaking = lvl(skills, 'sk_public_speaking');
  const fundraising    = lvl(skills, 'sk_fundraising');
  const stressMgmt     = lvl(skills, 'sk_stress_management');
  const learning       = lvl(skills, 'sk_learning');
  const productivity   = lvl(skills, 'sk_productivity');
  const negotiation    = lvl(skills, 'sk_negotiation');
  const accounting     = lvl(skills, 'sk_accounting');

  return {
    // +1 slot per 20 leadership levels, capped at +4
    teamSizeBonus: Math.min(4, Math.floor(leadership / 20)),

    // +1 project slot per 35 entrepreneurship levels, capped at +2
    activeProjectBonus: Math.min(2, Math.floor(entrepreneurship / 35)),

    // Combined pitch bonus: each contributes up to +10%, total max +20
    pitchAccuracyBonus: Math.min(20,
      Math.floor(publicSpeaking / 10) + Math.floor(fundraising / 10)
    ),

    // Stress reduction: scales 0→+10 over the 0-100 range (+1 per 10 levels)
    dailyStressBonus: Math.min(10, Math.floor(stressMgmt / 10)),

    // XP multiplier: 1.0 at level 0, 1.5 at level 100
    xpMultiplier: 1 + (learning / 100) * 0.5,

    // Energy saving: 0 at level 0, 0.15 at level 100
    energySavingFraction: Math.min(0.15, productivity / 100 * 0.15),

    // Salary discount: 0 at level 0, 0.20 at level 100
    salaryDiscountFraction: Math.min(0.20, negotiation / 100 * 0.20),

    canNegotiateRaise: negotiation >= 30,
    canAccessBankLoan: accounting >= 25,
    ipoSkillMet:       fundraising >= 50,
  };
}

// ─── Gate descriptions for UI (skill panel "what does this unlock?") ──────────

export interface GateDescription {
  skillId: string;
  thresholds: { level: number; description: string }[];
}

export const GATE_DESCRIPTIONS: GateDescription[] = [
  {
    skillId: 'sk_leadership',
    thresholds: [
      { level: 20, description: '+1 team slot' },
      { level: 40, description: '+2 team slots' },
      { level: 60, description: '+3 team slots' },
      { level: 80, description: '+4 team slots' },
    ],
  },
  {
    skillId: 'sk_entrepreneurship',
    thresholds: [
      { level: 35, description: '+1 active project slot' },
      { level: 70, description: '+2 active project slots' },
    ],
  },
  {
    skillId: 'sk_public_speaking',
    thresholds: [
      { level: 10, description: '+1% pitch accuracy' },
      { level: 50, description: '+5% pitch accuracy' },
      { level: 90, description: '+9% pitch accuracy (max +10%)' },
    ],
  },
  {
    skillId: 'sk_fundraising',
    thresholds: [
      { level: 10, description: '+1% pitch accuracy' },
      { level: 50, description: '+5% pitch accuracy · unlocks IPO skill gate' },
      { level: 90, description: '+9% pitch accuracy (max +10%)' },
    ],
  },
  {
    skillId: 'sk_stress_management',
    thresholds: [
      { level: 10, description: '+1 stress relief per day' },
      { level: 50, description: '+5 stress relief per day' },
      { level: 100, description: '+10 stress relief per day (max)' },
    ],
  },
  {
    skillId: 'sk_learning',
    thresholds: [
      { level: 25, description: '1.12× XP gain' },
      { level: 50, description: '1.25× XP gain' },
      { level: 100, description: '1.5× XP gain (max)' },
    ],
  },
  {
    skillId: 'sk_productivity',
    thresholds: [
      { level: 25, description: '3.75% energy cost reduction' },
      { level: 50, description: '7.5% energy cost reduction' },
      { level: 100, description: '15% energy cost reduction (max)' },
    ],
  },
  {
    skillId: 'sk_negotiation',
    thresholds: [
      { level: 30, description: 'Unlock: partial raise negotiation in NPC dialogs' },
      { level: 60, description: '12% salary discount on new hires' },
      { level: 100, description: '20% salary discount on new hires (max)' },
    ],
  },
  {
    skillId: 'sk_accounting',
    thresholds: [
      { level: 25, description: 'Unlock: bank loan access' },
    ],
  },
];
