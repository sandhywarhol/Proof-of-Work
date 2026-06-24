import encountersData from '@/data/location-encounters.json';
import npcsData from '@/data/npcs.json';
import { LocationEncounter, ActiveEncounter } from '@/types/encounter';
import { NPCProfile } from '@/types/npc';
import { useEncounterStore } from '@/store/encounterStore';
import { usePlayerStore } from '@/store/playerStore';

const allEncounters = encountersData as LocationEncounter[];
const allNPCs = npcsData as NPCProfile[];

// Background images per location — folder is /images/Background/ (capital B)
const LOCATION_BACKGROUNDS: Record<string, string> = {
  loc_home:      '/images/Background/home.png',
  loc_bed:       '/images/Background/bed.png',
  loc_workspace: '/images/Background/workspace.png',
  loc_cafe:      '/images/Background/cafe.png',
  loc_web3_hub:  '/images/Background/web3 hub.png',
  loc_gym:       '/images/Background/home workspace.png',
  loc_market:    '/images/Background/homepage.png',
  loc_park:      '/images/Background/homepage.png',
  loc_crypto_exchange: '/images/Background/homepage.png',
  loc_coworking: '/images/Background/home workspace.png',
  loc_food_street: '/images/Background/cafe.png',
  loc_game_center: '/images/Background/home.png',
};
const FALLBACK_BG = '/images/Background/homepage.png';

export const encounterEngine = {
  /**
   * Roll for a random encounter at the given location.
   * Call this after a successful travelTo().
   */
  rollForEncounter(locationId: string, currentDay: number = 1): boolean {
    const relationships = usePlayerStore.getState().relationships;

    const pool = allEncounters.filter(e => {
      if (e.locationId !== locationId) return false;
      if (e.minDay !== undefined && currentDay < e.minDay) return false;
      
      if (e.requiresRelationship) {
        const rel = relationships[e.npcId];
        if (e.requiresRelationship.affinity && (rel?.affinity || 0) < e.requiresRelationship.affinity) return false;
        if (e.requiresRelationship.trust && (rel?.trust || 0) < e.requiresRelationship.trust) return false;
        if (e.requiresRelationship.respect && (rel?.respect || 0) < e.requiresRelationship.respect) return false;
        if (e.requiresRelationship.loyalty && (rel?.loyalty || 0) < e.requiresRelationship.loyalty) return false;
      }

      return true;
    });

    if (pool.length === 0) return false;

    // Proper Fisher-Yates shuffle to ensure uniform randomness
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const picked = shuffled.find(e => Math.random() < e.triggerChance);
    if (!picked) return false;

    const npc = allNPCs.find(n => n.id === picked.npcId);
    if (!npc) return false;

    let npcUrl = npc.characterUrl ?? npc.avatarUrl;
    if (locationId === 'loc_bed' && npc.id === 'npc_partner') {
      npcUrl = '/images/Default Character/npc_partner bed.svg';
    }

    const active: ActiveEncounter = {
      encounter: picked,
      npcName: npc.name.en,
      npcCharacterUrl: npcUrl,
      locationBackground: LOCATION_BACKGROUNDS[locationId] ?? FALLBACK_BG,
      phase: 'npc_talking',
      chosenResponse: null,
      chosenConsequences: null,
    };

    useEncounterStore.getState().setEncounter(active);
    return true;
  },

  getLocationBackground(locationId: string): string {
    return LOCATION_BACKGROUNDS[locationId] ?? FALLBACK_BG;
  }
};
