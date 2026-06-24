import { LocalizedString } from './i18n';

export type SkillCategory = 'Core' | 'Career' | 'Business' | 'Web3' | 'AI' | 'Financial' | 'Influence' | 'Mindset' | 'Hidden';

export interface SkillDefinition {
  id: string;
  name: LocalizedString;
  category: SkillCategory;
  description: LocalizedString;
}

export interface PlayerSkill {
  id: string;
  level: number; // 0 to 100
  xp: number; // 0 to 100 (progress to next level)
}

// Helper to determine skill tier based on level
export const getSkillTier = (level: number): string => {
  if (level <= 20) return "Beginner";
  if (level <= 50) return "Intermediate";
  if (level <= 80) return "Advanced";
  if (level <= 99) return "Expert";
  return "World Class";
};
