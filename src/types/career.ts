import { LocalizedString } from './i18n';
import { EventRequirements } from './events';

export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Freelance' | 'Student';
export type CareerCategory = 'Corporate' | 'Creative' | 'Technology' | 'Web3' | 'Community' | 'Service';

export interface JobIncome {
  amount: number; // Income per day
  currency: 'USD' | 'Crypto'; // Or whatever currency you want later
}

export interface JobDefinition {
  id: string;
  title: LocalizedString;
  companyName: string;
  category: CareerCategory;
  employmentType: EmploymentType;
  
  // Daily costs and rewards
  dailyIncome: JobIncome;
  dailyEnergyCost: number; // How much energy it drains per day
  
  description: LocalizedString;
  
  // To get the job
  requirements?: EventRequirements;
  
  // Potential progression
  promotionToJobId?: string; // ID of the next job in the tier
}

export interface PlayerJobState {
  jobId: string;
  daysActive: number;
  performance: number; // 0 to 100
  isSuspended?: boolean; // E.g. if they get burnout
}
