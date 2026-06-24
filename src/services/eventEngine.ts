import eventsData from '@/data/events.json';
import { GameEvent, EventRequirements } from '@/types/events';
import { PlayerStore } from '@/store/playerStore';

export class EventEngine {
  private events: GameEvent[];

  constructor() {
    this.events = eventsData as GameEvent[];
  }

  // Checks if a single requirement object is met by the player
  public checkRequirements(req: EventRequirements | undefined, state: PlayerStore): boolean {
    if (!req) return true; // No requirements = always met

    if (req.minEnergy !== undefined && state.stats.energy < req.minEnergy) return false;
    if (req.minMoney !== undefined && state.stats.money < req.minMoney) return false;
    if (req.minReputation !== undefined && state.stats.reputation < req.minReputation) return false;
    if (req.dayGreaterThan !== undefined && state.day <= req.dayGreaterThan) return false;

    // Check Skills
    if (req.requiredSkills) {
      for (const skillId of req.requiredSkills) {
        if (!state.skills[skillId] || state.skills[skillId].level < 1) {
          return false;
        }
      }
    }

    // Check Relationships
    if (req.requiredRelationships) {
      for (const relReq of req.requiredRelationships) {
        const playerRel = state.relationships[relReq.npcId];
        if (!playerRel) return false;
        if (relReq.minTrust !== undefined && playerRel.trust < relReq.minTrust) return false;
        if (relReq.minRespect !== undefined && playerRel.respect < relReq.minRespect) return false;
      }
    }

    return true;
  }

  public getAvailableEvents(state: PlayerStore): GameEvent[] {
    return this.events.filter(event => {
      // 1. Check if unique event already occurred
      if (event.type === 'unique' && state.eventHistory.includes(event.id)) {
        return false;
      }

      // 2. Check trigger requirements
      if (!this.checkRequirements(event.triggerRequirements, state)) {
        return false;
      }

      // Hide hidden events from random pool? (For now, just return them if requirements met)
      return true;
    });
  }

  public getRandomEvent(state: PlayerStore): GameEvent | null {
    const available = this.getAvailableEvents(state);
    if (available.length === 0) return null;

    const rarityWeights: Record<string, number> = {
      Common: 50,
      Uncommon: 25,
      Rare: 15,
      Epic: 7,
      Legendary: 3,
    };

    // Build weighted pool: repeat each event according to its rarity weight
    const pool: GameEvent[] = available.flatMap(event =>
      Array(rarityWeights[event.rarity] ?? 10).fill(event)
    );
    return pool[Math.floor(Math.random() * pool.length)];
  }

  public getEventById(id: string): GameEvent | undefined {
    return this.events.find(e => e.id === id);
  }
}

export const eventEngine = new EventEngine();
