import { LocalizedString } from './i18n';
import { EventRequirements, EventConsequences, EventRarity } from './events';

export type OpportunityCategory = 'Job' | 'Grant' | 'Hackathon' | 'Mentorship' | 'Funding' | 'Partnership' | 'Networking';
export type OpportunityStatus = 'Discovered' | 'Available' | 'Accepted' | 'Rejected' | 'Expired';

export interface Opportunity {
  id: string;
  title: LocalizedString;
  description: LocalizedString;
  category: OpportunityCategory;
  rarity: EventRarity;
  
  // How long this opportunity stays available once discovered
  durationDays: number;
  
  // Requirements needed to ACCEPT the opportunity
  requirements?: EventRequirements;
  
  // Consequences of accepting
  successConsequences: EventConsequences;
  
  // Optional consequences if they accept but fail (chance based or skill check based later)
  failureConsequences?: EventConsequences;
  
  // Consequences of letting it expire or rejecting
  rejectionConsequences?: EventConsequences;
  
  imageUrl?: string;
}

export interface PlayerOpportunityState {
  opportunityId: string;
  status: OpportunityStatus;
  daysRemaining: number;
}
