export type LocationCategory = 'Core' | 'Education' | 'Career' | 'Project' | 'Relationship' | 'Health' | 'Financial' | 'Event' | 'Marketplace' | 'Dark' | 'Endgame';

export interface LocationBuff {
  type: 'EnergyRecovery' | 'MentalRecovery' | 'ProjectEfficiency' | 'NetworkingGain' | 'OpportunityDiscovery' | 'LearningSpeed' | 'SkillGain' | 'RelationshipGrowth' | 'FitnessGain' | 'HealthGain' | 'WealthGain';
  value: number; // The multiplier or flat bonus
}

export interface WorldLocation {
  id: string;
  name: { en: string; id: string };
  description: { en: string; id: string };
  category: LocationCategory;

  // Background image shown in game when player is at this location
  backgroundImage?: string;
  
  // Is this location unlocked by default?
  isUnlockedDefault: boolean;
  
  // Base buffs this location provides when active
  buffs: LocationBuff[];
  
  // Cost to travel here
  travelCost: {
    energy: number;
    money: number;
    time: number; // Fraction of a day or hours
  };
  
  // Certain locations have requirements to unlock
  unlockRequirements?: {
    minMoney?: number;
    minReputation?: number;
    requiredSkillId?: string;
    requiredSkillLevel?: number;
  };
}
