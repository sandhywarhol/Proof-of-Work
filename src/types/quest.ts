import { LocalizedString } from "./i18n";

export type QuestCategory = 'Career' | 'Project' | 'Skill' | 'Relationship' | 'Opportunity' | 'Wellness';

export interface QuestReward {
  money?: number;
  energy?: number;
  reputation?: number;
  skillXp?: {
    skillId: string;
    amount: number;
  };
}

export interface QuestTemplate {
  id: string;
  title: LocalizedString;
  category: QuestCategory;
  reward: QuestReward;
  // Weight or condition to determine when this quest appears
  // For MVP, we'll just pick randomly
}

export interface DailyQuest {
  id: string; // Unique instance ID
  templateId: string;
  title: LocalizedString;
  category: QuestCategory;
  reward: QuestReward;
  progress: number;
  target: number; // For MVP this will usually be 1
  isCompleted: boolean;
  isClaimed: boolean;
}
