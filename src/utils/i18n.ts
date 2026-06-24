import { SupportedLanguage } from "@/types/i18n";

export const uiTranslations: Record<string, Record<SupportedLanguage, string>> = {
  energy: { en: "Energy", id: "Energi", zh: "能量", ja: "エネルギー", ko: "에너지", ru: "Энергия" },
  capital: { en: "Capital", id: "Modal", zh: "资本", ja: "資本", ko: "자본", ru: "Капитал" },
  influence: { en: "Influence", id: "Pengaruh", zh: "影响力", ja: "影響力", ko: "영향력", ru: "Влияние" },
  career: { en: "Career", id: "Karir", zh: "职业", ja: "キャリア", ko: "경력", ru: "Карьера" },
  education: { en: "Education", id: "Pendidikan", zh: "教育", ja: "教育", ko: "교육", ru: "Образование" },
  markets: { en: "Markets", id: "Pasar", zh: "市场", ja: "市場", ko: "시장", ru: "Рынки" },
  network: { en: "Network", id: "Relasi", zh: "网络", ja: "ネットワーク", ko: "네트워크", ru: "Сеть" },
  dailyAgenda: { en: "Daily Agenda", id: "Agenda Harian", zh: "每日议程", ja: "毎日の予定", ko: "일일 의제", ru: "Повестка дня" },
  activeEvent: { en: "Active Event", id: "Event Aktif", zh: "活动事件", ja: "アクティブなイベント", ko: "활성 이벤트", ru: "Активное событие" },
  executivePass: { en: "Executive Pass", id: "Tiket Eksekutif", zh: "行政通行证", ja: "エグゼクティブパス", ko: "이그제큐티브 패스", ru: "Эксклюзивный пропуск" },
  ready: { en: "Ready", id: "Siap", zh: "准备就绪", ja: "準備完了", ko: "준비 완료", ru: "Готов" },
  advanceDay: { en: "Advance Day", id: "Lanjut Hari", zh: "推进日期", ja: "日を進める", ko: "날짜 진행", ru: "Следующий день" },
  statusOnline: { en: "Status: Online", id: "Status: Online", zh: "状态: 在线", ja: "ステータス: オンライン", ko: "상태: 온라인", ru: "Статус: В сети" }
};

export const t = (key: keyof typeof uiTranslations, lang: SupportedLanguage): string => {
  if (!uiTranslations[key]) return key;
  return uiTranslations[key][lang] || uiTranslations[key]['en'] || key;
};
