import { LocalizedString } from './i18n';

export type EventCategory = 'Career' | 'Project' | 'Relationship' | 'Health' | 'Finance' | 'Web3' | 'AI' | 'Moral' | 'Random';
export type EventRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';
export type EventImpactTier = 'Minor' | 'Major' | 'Life-changing';

export interface EventRequirements {
  minEnergy?: number;
  minMoney?: number;
  minReputation?: number;
  requiredSkills?: string[]; // Array of skill IDs required
  requiredRelationships?: { npcId: string; minTrust?: number; minRespect?: number }[];
  dayGreaterThan?: number;
}

export interface RelationshipImpact {
  npcId: string;
  trustChange?: number;
  respectChange?: number;
  affinityChange?: number;
  loyaltyChange?: number;
  influenceChange?: number;
}

export interface EventConsequences {
  energy?: number;
  money?: number;
  happiness?: number;
  reputation?: number;
  focus?: number;
  stress?: number;
  health?: number;
  relationshipChanges?: RelationshipImpact[];
  unlockOpportunity?: string;
  triggerFollowUpEvent?: string;
}

export interface EventChoice {
  id: string;
  text: LocalizedString;
  requirements?: EventRequirements; // If requirements not met, choice is disabled
  consequences: EventConsequences;
}

export interface GameEvent {
  id: string;
  type: 'repeatable' | 'unique' | 'hidden';
  category: EventCategory;
  rarity: EventRarity;
  impactTier: EventImpactTier;
  title: LocalizedString;
  description: LocalizedString;
  imageUrl?: string;
  triggerRequirements?: EventRequirements;
  choices: EventChoice[];
}
