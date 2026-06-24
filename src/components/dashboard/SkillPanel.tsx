"use client";

import { usePlayerStore } from "@/store/playerStore";
import { getSkillTier, SkillDefinition } from "@/types/skills";
import { t } from "@/utils/i18n";
import { User, Award, Brain, Briefcase, Zap, Star } from "lucide-react";
import skillsData from "@/data/skills.json";
import { useMemo } from "react";

const allSkills = skillsData as SkillDefinition[];

export default function SkillPanel() {
  const { identity, skills, language } = usePlayerStore();

  // Helper to safely get localized string
  const getLocalizedText = (textObj: any, lang: string): string => {
    if (!textObj) return "";
    return textObj[lang] || textObj.en || "";
  };

  // Group skills by category for display
  const groupedSkills = useMemo(() => {
    const groups: Record<string, SkillDefinition[]> = {};
    allSkills.forEach(skill => {
      if (!groups[skill.category]) {
        groups[skill.category] = [];
      }
      groups[skill.category].push(skill);
    });
    return groups;
  }, []);

  return (
    <div className="bg-black/50 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-2xl overflow-hidden h-full flex flex-col">
      
      {/* Profile Header (This is where the character asset goes) */}
      <div className="p-6 border-b border-white/10 bg-gradient-to-b from-white/5 to-transparent relative overflow-hidden">
        {/* Placeholder for Character Asset */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/20 to-blue-500/0 blur-2xl rounded-full pointer-events-none"></div>
        
        <div className="flex items-center gap-5 relative z-10">
          <div className="w-24 h-24 bg-black/50 rounded-full border-4 border-emerald-500/50 p-1 flex items-center justify-center overflow-hidden shadow-[0_0_30px_rgba(16,185,129,0.3)] backdrop-blur-md">
            {identity.avatarUrl ? (
              <img src={identity.avatarUrl} alt="Avatar" className="w-full h-full object-cover object-top origin-top scale-[2.5]" />
            ) : (
              <User size={40} className="text-zinc-500" />
            )}
          </div>
          
          <div>
            <div className="text-amber-400 text-[10px] font-bold tracking-[0.2em] uppercase mb-1 drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]">Novice Founder</div>
            <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-white/90 to-white/50 tracking-tight drop-shadow-md mb-2">{identity.name || "Player One"}</h2>
            <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-white/60">
              <span className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">Level 1</span>
              <span>{identity.gender || "Unknown"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Skills Container */}
      <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
        <h3 className="text-xs font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2 drop-shadow-md">
          <Brain size={18} className="text-purple-400" />
          Skill Matrix
        </h3>

        <div className="space-y-8">
          {Object.entries(groupedSkills).map(([category, catSkills]) => (
            <div key={category}>
              <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3 pb-2 border-b border-white/5">
                {category}
              </h4>
              
              <div className="grid gap-4">
                {catSkills.map(skillDef => {
                  const playerSkill = skills[skillDef.id] || { level: 0, xp: 0 };
                  const tier = getSkillTier(playerSkill.level);
                  
                  return (
                    <div key={skillDef.id} className="bg-gradient-to-b from-white/[0.08] to-white/[0.02] hover:from-white/[0.12] hover:to-white/[0.05] transition-all rounded-2xl p-4 border border-white/10 shadow-lg relative overflow-hidden group">
                      {/* Ambient Glow */}
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 via-emerald-500/5 to-emerald-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"></div>

                      <div className="flex justify-between items-start mb-3 relative z-10">
                        <div>
                          <div className="text-base font-bold text-white/90 drop-shadow-sm mb-0.5 tracking-wide">
                            {getLocalizedText(skillDef.name, language)}
                          </div>
                          <div className="text-[10px] text-zinc-400 font-semibold tracking-widest uppercase">
                            {tier}
                          </div>
                        </div>
                        <div className="bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 text-xs font-extrabold text-emerald-400 flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
                          <Star size={12} className="text-emerald-400 fill-emerald-400/20" />
                          {playerSkill.level}
                        </div>
                      </div>
                      
                      {/* Progress Bar */}
                      <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-white/5 relative z-10 shadow-inner">
                        <div 
                          className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-700 shadow-[0_0_10px_rgba(52,211,153,0.5)]"
                          style={{ width: `${playerSkill.xp}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
