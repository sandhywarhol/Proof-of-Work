export type SupportedLanguage = 'en' | 'zh' | 'ru' | 'ja' | 'ko' | 'id';

export type LocalizedString = {
  [key in SupportedLanguage]?: string;
} & {
  en: string; // English is required as fallback
};
