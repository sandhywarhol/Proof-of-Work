"use client";

import { usePlayerStore } from "@/store/playerStore";
import { getSkillTier, SkillDefinition } from "@/types/skills";
import { X, Activity, Brain, User, Zap, Heart, Flame, Shield, Award, Star, SmilePlus, TrendingUp, Lock, CheckCircle2 } from "lucide-react";
import skillsData from "@/data/skills.json";
import { useMemo, useState } from "react";
import { t } from "@/utils/i18n";
import { useRouter } from "next/navigation";
import { GATE_DESCRIPTIONS } from "@/data/skill-gates";

const allSkills = skillsData as SkillDefinition[];

interface CharacterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CharacterModal({ isOpen, onClose }: CharacterModalProps) {
  const router = useRouter();
  const { identity, stats, skills, language } = usePlayerStore();
  const [imgErr, setImgErr] = useState(false);

  const getLocalizedText = (textObj: any, lang: string): string => {
    if (!textObj) return "";
    return textObj[lang] || textObj.en || "";
  };

  const groupedSkills = useMemo(() => {
    const groups: Record<string, SkillDefinition[]> = {};
    allSkills.forEach(skill => {
      if (!groups[skill.category]) groups[skill.category] = [];
      groups[skill.category].push(skill);
    });
    return groups;
  }, []);

  // Compute player level from total skill levels accumulated
  const totalSkillLevels = Object.values(skills).reduce((sum, s) => sum + (s.level || 0), 0);
  const playerLevel = Math.max(1, Math.floor(totalSkillLevels / 3) + 1);
  const levelTitles: Record<number, string> = {
    1: 'Novice', 2: 'Apprentice', 3: 'Developer', 4: 'Builder',
    5: 'Hacker', 6: 'Operator', 7: 'Founder', 8: 'Visionary',
    9: 'Legend', 10: 'Proof of Work'
  };
  const levelTitle = levelTitles[Math.min(playerLevel, 10)] || 'Legend';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[1200px] h-[80vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl relative overflow-hidden font-sans">

        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/20">
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-white/50 tracking-widest uppercase drop-shadow-md">
            Proof of Work <span className="text-emerald-400 font-black ml-2">ONLINE</span>
          </h1>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors cursor-pointer bg-white/5 hover:bg-white/10 p-2 rounded-full backdrop-blur-md">
            <X size={24} strokeWidth={2} />
          </button>
        </div>

        {/* 3 Columns Layout */}
        <div className="flex flex-1 h-full overflow-hidden relative">

          {/* Column 1: STATS */}
          <div className="w-[320px] bg-black/20 border-r border-white/10 flex flex-col backdrop-blur-md relative z-10">
            <div className="px-6 py-4 border-b border-white/10 text-white/90 font-bold text-xs tracking-[0.2em] uppercase bg-white/5">
              {t('coreStats', language) || "Core Stats"}
            </div>

            <div className="p-6 space-y-5 flex-1 overflow-y-auto custom-scrollbar">
              <StatBar icon={<Zap size={14} className="text-yellow-400"/>} label="Energy" value={stats.energy} barColor="from-yellow-500 to-yellow-300" />
              <StatBar icon={<Heart size={14} className="text-rose-400"/>} label="Health" value={stats.health} barColor="from-rose-500 to-rose-300" />
              <StatBar icon={<Flame size={14} className="text-orange-400"/>} label="Focus" value={stats.focus} barColor="from-orange-500 to-orange-300" />
              <StatBar icon={<Activity size={14} className="text-blue-400"/>} label="Stress" value={stats.stress} barColor="from-blue-500 to-blue-300" />
              <StatBar icon={<SmilePlus size={14} className="text-pink-400"/>} label="Happiness" value={stats.happiness} barColor="from-pink-500 to-pink-300" />
              <StatBar icon={<Brain size={14} className="text-violet-400"/>} label="Mental Health" value={stats.mentalHealth} barColor="from-violet-500 to-violet-300" />

              <div className="pt-2 border-t border-white/10 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-zinc-400 flex items-center gap-1.5"><TrendingUp size={13}/> Reputation</span>
                  <span className="text-white font-bold text-sm">{stats.reputation}<span className="text-zinc-500">/100</span></span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-zinc-400 flex items-center gap-1.5"><Star size={13} className="text-amber-400 fill-amber-400"/> Diamonds</span>
                  <span className="text-amber-400 font-bold text-sm">{stats.diamonds.toLocaleString()}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <div className="text-[10px] text-emerald-400 font-extrabold tracking-widest uppercase mb-1">Total Capital</div>
                <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-white/70">${stats.money.toLocaleString()}</div>
              </div>

              <div className="mt-4">
                <button
                  onClick={() => { onClose(); router.push('/legacy'); }}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500/20 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 border border-amber-500/40 text-amber-400 py-4 rounded-xl text-xs font-black tracking-widest uppercase transition-all"
                >
                  <Award size={16} /> View Legacy
                </button>
              </div>
            </div>
          </div>

          {/* Column 2: SKILLS */}
          <div className="w-[450px] bg-black/10 border-r border-white/10 flex flex-col relative z-10 backdrop-blur-sm">
            <div className="px-6 py-4 border-b border-white/10 text-white/90 font-bold text-xs tracking-[0.2em] uppercase bg-white/5">
              Skill Matrix
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
              {Object.entries(groupedSkills).map(([category, catSkills]) => (
                <div key={category}>
                  <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-4 border-b border-white/5 pb-2">
                    {category}
                  </h4>
                  <div className="space-y-5">
                    {catSkills.map(skillDef => {
                      const playerSkill = skills[skillDef.id];
                      const unlocked = playerSkill && (playerSkill.level > 0 || playerSkill.xp > 0);
                      const level = playerSkill?.level ?? 0;
                      const xp    = playerSkill?.xp    ?? 0;
                      const tier  = getSkillTier(level);

                      // Gate hints: highest achieved + next upcoming
                      const gateDesc = GATE_DESCRIPTIONS.find(g => g.skillId === skillDef.id);
                      const achievedThreshold = gateDesc
                        ? [...gateDesc.thresholds].reverse().find(t => level >= t.level) ?? null
                        : null;
                      const nextThreshold = gateDesc
                        ? gateDesc.thresholds.find(t => level < t.level) ?? null
                        : null;

                      return (
                        <div key={skillDef.id} className={`group cursor-default transition-opacity duration-300 ${unlocked ? "opacity-100" : "opacity-35"}`}>
                          <div className="flex justify-between text-xs font-bold uppercase tracking-wider mb-2">
                            <span className={unlocked ? "text-white/80" : "text-zinc-500"}>
                              {unlocked ? null : <Lock size={9} className="inline mr-1.5 mb-0.5 opacity-60" />}
                              {getLocalizedText(skillDef.name, language)}
                              {unlocked && <span className="text-zinc-500 font-semibold normal-case ml-2">({tier})</span>}
                            </span>
                            <span className={unlocked ? "text-emerald-400" : "text-zinc-600"}>
                              {unlocked ? `Lv.${level}` : "Locked"}
                            </span>
                          </div>
                          <div className="h-2 bg-black/40 rounded-full overflow-hidden flex gap-1 border border-white/5 shadow-inner">
                            {[...Array(10)].map((_, i) => {
                              const isActive = unlocked && xp > i * 10;
                              return (
                                <div key={i} className={`flex-1 h-full transition-colors duration-500 ${isActive ? "bg-gradient-to-r from-emerald-500 to-emerald-400" : "bg-white/5"}`} />
                              );
                            })}
                          </div>
                          {/* Skill gate hints */}
                          {gateDesc && (
                            <div className="mt-1.5 flex items-center gap-x-3 gap-y-0.5 flex-wrap min-h-[14px]">
                              {achievedThreshold && (
                                <span className="flex items-center gap-1 text-[10px] text-emerald-500 font-bold">
                                  <CheckCircle2 size={9} />
                                  {achievedThreshold.description}
                                </span>
                              )}
                              {nextThreshold && (
                                <span className="text-[10px] text-zinc-600 font-medium">
                                  {achievedThreshold ? "→ " : ""}Lv.{nextThreshold.level}: {nextThreshold.description}
                                </span>
                              )}
                              {achievedThreshold && !nextThreshold && (
                                <span className="text-[10px] text-emerald-500/50 font-medium">Max gate reached</span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: CHARACTER VIEWER */}
          <div className="flex-1 relative flex flex-col items-center justify-end overflow-hidden bg-gradient-to-br from-white/[0.02] to-black/20">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none"></div>

            <div className="absolute top-0 right-0 p-8 text-right z-20">
              <div className="text-emerald-400 font-black text-2xl tracking-widest uppercase">{identity.name || "Player"}</div>
              {/* Dynamic level */}
              <div className="text-white/80 font-semibold text-xs tracking-[0.3em] uppercase mt-1">Level {playerLevel} — {levelTitle}</div>
              <div className="text-white/50 text-[10px] tracking-widest uppercase mt-3 px-3 py-1 bg-white/5 rounded-full inline-block border border-white/10 backdrop-blur-md">
                Age: {identity.age || 22} • {identity.gender || "Unknown"}
              </div>
            </div>

            <div className="absolute inset-0 flex justify-center items-end pointer-events-none">
              {identity.characterUrl && !imgErr ? (
                <img 
                  src={identity.characterUrl} 
                  onError={() => setImgErr(true)}
                  alt="Character Model" 
                  className="h-[97%] w-auto object-bottom drop-shadow-[0_0_30px_rgba(0,0,0,0.8)] pointer-events-auto" 
                />
              ) : (
                <img 
                  src="/images/Default Character/Default character.svg" 
                  alt="Character Model" 
                  className="h-[97%] w-auto object-bottom drop-shadow-[0_0_30px_rgba(0,0,0,0.8)] pointer-events-auto" 
                />
              )}
            </div>

            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none z-20"></div>
          </div>

        </div>
      </div>
    </div>
  );
}

function StatBar({ icon, label, value, barColor }: { icon: React.ReactNode; label: string; value: number; barColor: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs font-bold text-white uppercase tracking-wider">
        <span className="flex items-center gap-2">{icon} {label}</span>
        <span className="text-white/80">{value}/100</span>
      </div>
      <div className="h-1.5 bg-black/50 rounded-full overflow-hidden border border-white/5 shadow-inner">
        <div className={`h-full bg-gradient-to-r ${barColor}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }}></div>
      </div>
    </div>
  );
}
