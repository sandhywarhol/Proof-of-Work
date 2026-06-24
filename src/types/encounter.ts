import { LocalizedString } from './i18n';

export interface EncounterConsequences {
  energy?: number;
  money?: number;
  reputation?: number;
  affinity?: number;
  trust?: number;
  respect?: number;
  loyalty?: number;
  stress?: number;
  mentalHealth?: number;
  questCategory?: string;
  skillXp?: { skillId: string; amount: number }[];
}

export interface EncounterChoice {
  id: string;
  text: LocalizedString;
  response: LocalizedString;
  consequences?: EncounterConsequences;
}

export interface LocationEncounter {
  id: string;
  locationId: string;
  npcId: string;
  triggerChance: number;       // 0.0 - 1.0
  minDay?: number;             // only trigger after this day
  requiresRelationship?: {     // Memory mechanism
    trust?: number;
    respect?: number;
    affinity?: number;
    loyalty?: number;
  };
  opening: LocalizedString;    // NPC's opening line; supports {playerName}
  choices: EncounterChoice[];  // player's response options
}

// Zustand state for an in-progress encounter
export interface ActiveEncounter {
  encounter: LocationEncounter;
  npcName: string;
  npcCharacterUrl: string;
  locationBackground: string;
  phase: 'npc_talking' | 'awaiting_answer' | 'showing_choices' | 'npc_response' | 'ended';
  chosenResponse: LocalizedString | null;
  chosenConsequences: EncounterConsequences | null;
}
