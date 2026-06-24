import { LocalizedString } from './i18n';

export type NPCCategory = 'System' | 'Supporting' | 'Core' | 'Legendary';
export type RelationshipLevel = 'Stranger' | 'Acquaintance' | 'Friend' | 'Close Friend' | 'Best Friend' | 'Partner' | 'Family' | 'Rival' | 'Enemy';

export interface NPCProfile {
  id: string;
  name: LocalizedString;
  category: NPCCategory;
  profession: LocalizedString;
  archetype: string;
  avatarUrl: string;
  characterUrl?: string;
  description: LocalizedString;
}

export interface RelationshipStats {
  npcId: string;
  level: RelationshipLevel;
  trust: number;     // 0-100
  respect: number;   // 0-100
  affinity: number;  // 0-100
  loyalty: number;   // 0-100
  influence: number; // 0-100
}

export const getOverallRelationshipScore = (stats: RelationshipStats): number => {
  return Math.floor((stats.trust + stats.respect + stats.affinity + stats.loyalty) / 4);
};

// Full definition shape used by the admin NPC builder tool
export interface NPCDefinition {
  id: string;
  name: string;
  archetype: string;
  avatarUrl: string;
  characterUrl?: string;
  personality: string[];
  needs: string[];
  baseTrust: number;
  baseRespect: number;
  baseAffinity: number;
  baseInfluence: number;
  dialogues: string[];
}
