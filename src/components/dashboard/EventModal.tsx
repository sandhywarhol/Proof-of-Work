"use client";

import { usePlayerStore } from "@/store/playerStore";
import { LocalizedString } from "@/types/i18n";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Heart, TrendingUp, AlertTriangle, Frown, Shield, Lock, Unlock, Star, Briefcase, Cpu } from "lucide-react";
import { eventEngine } from "@/services/eventEngine";

// Helper to safely get localized string
const getLocalizedText = (textObj: LocalizedString, lang: string): string => {
  if (!textObj) return "";
  return textObj[lang as keyof LocalizedString] || textObj.en || "";
};

export default function EventModal() {
  const { activeEvent, language, resolveEvent } = usePlayerStore();

  if (!activeEvent) return null;

  const title = getLocalizedText(activeEvent.title, language);
  const description = getLocalizedText(activeEvent.description, language);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />

        {/* Modal Content */}
        <motion.div 
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="relative w-full max-w-xl bg-white/5 backdrop-blur-3xl border border-white/20 rounded-3xl shadow-[0_0_100px_rgba(0,0,0,0.8)] overflow-hidden font-sans"
        >
          {/* Header */}
          <div className="bg-black/40 p-6 border-b border-white/10 flex items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-[40px] pointer-events-none"></div>
            
            <div className="bg-amber-500/20 border border-amber-500/30 p-3 rounded-2xl text-amber-400 relative z-10 shadow-[inset_0_0_15px_rgba(245,158,11,0.2)]">
              <AlertTriangle size={28} />
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-amber-500/80 text-[10px] font-black tracking-[0.2em] uppercase drop-shadow-md">{activeEvent.rarity} {activeEvent.category} Event</span>
              </div>
              <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60 tracking-tight">{title}</h2>
            </div>
          </div>

          {/* Body */}
          <div className="p-8 relative">
            <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent opacity-30 pointer-events-none"></div>
            <p className="text-white/80 text-lg leading-relaxed mb-8 relative z-10 font-medium">
              {description}
            </p>

            {/* Choices */}
            <div className="flex flex-col gap-3 relative z-10">
              {/* Escape hatch: skip button when event might have no valid choices */}
              {activeEvent.choices.every(c => !eventEngine.checkRequirements(c.requirements, usePlayerStore.getState())) && (
                <button
                  onClick={() => resolveEvent({})}
                  className="w-full text-left p-3 rounded-xl bg-zinc-800/60 hover:bg-zinc-700/60 border border-white/5 text-zinc-400 hover:text-zinc-200 text-xs font-bold tracking-widest uppercase transition-all"
                >
                  Skip / Ignore this event
                </button>
              )}
              {activeEvent.choices.map((choice, index) => {
                const choiceText = getLocalizedText(choice.text, language);
                const state = usePlayerStore.getState();
                const isMet = eventEngine.checkRequirements(choice.requirements, state);
                
                return (
                  <button
                    key={index}
                    disabled={!isMet}
                    onClick={() => resolveEvent(choice.consequences)}
                    className={`w-full text-left p-4 rounded-2xl transition-all group flex flex-col gap-3 shadow-lg relative overflow-hidden backdrop-blur-md border ${
                      isMet 
                        ? 'bg-black/40 hover:bg-white/10 border-white/10 active:scale-[0.98] cursor-pointer' 
                        : 'bg-black/60 border-red-500/20 opacity-75 cursor-not-allowed'
                    }`}
                  >
                    {isMet && <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/5 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>}
                    
                    <div className="flex justify-between items-center w-full relative z-10">
                      <div className="flex items-center gap-3">
                        {!isMet && <Lock size={16} className="text-red-500/70" />}
                        <span className={`font-bold text-lg ${isMet ? 'text-white' : 'text-white/50'}`}>{choiceText}</span>
                      </div>
                    </div>
                    
                    {/* Requirement Warning */}
                    {!isMet && choice.requirements && (
                      <div className="text-[10px] text-red-400 font-bold uppercase tracking-widest bg-red-500/10 px-3 py-1.5 rounded-lg w-fit">
                        Requirements Not Met
                      </div>
                    )}

                    {/* Preview of consequences */}
                    {isMet && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        {choice.consequences.money !== undefined && (
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${choice.consequences.money > 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                            {choice.consequences.money > 0 ? "+" : ""}${Math.abs(choice.consequences.money).toLocaleString('id-ID')}
                          </span>
                        )}
                        {choice.consequences.energy !== undefined && (
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider flex items-center ${choice.consequences.energy > 0 ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400"}`}>
                            <Zap size={10} className="mr-1"/> {choice.consequences.energy > 0 ? "+" : ""}{choice.consequences.energy} NRG
                          </span>
                        )}
                        {choice.consequences.reputation !== undefined && (
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider flex items-center ${choice.consequences.reputation > 0 ? "bg-blue-500/20 text-blue-400" : "bg-red-500/20 text-red-400"}`}>
                            <TrendingUp size={10} className="mr-1"/> {choice.consequences.reputation > 0 ? "+" : ""}{choice.consequences.reputation} REP
                          </span>
                        )}
                        {choice.consequences.health !== undefined && (
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider flex items-center ${choice.consequences.health > 0 ? "bg-rose-500/20 text-rose-400" : "bg-red-700/20 text-red-400"}`}>
                            <Heart size={10} className="mr-1"/> {choice.consequences.health > 0 ? "+" : ""}{choice.consequences.health} HP
                          </span>
                        )}
                        {choice.consequences.stress !== undefined && (
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider flex items-center ${choice.consequences.stress < 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-orange-500/20 text-orange-400"}`}>
                            <Shield size={10} className="mr-1"/> {choice.consequences.stress > 0 ? "+" : ""}{choice.consequences.stress} STRESS
                          </span>
                        )}
                        {choice.consequences.relationshipChanges && choice.consequences.relationshipChanges.length > 0 && (
                          <span className="text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider flex items-center bg-rose-500/20 text-rose-400">
                            <Heart size={10} className="mr-1"/> Bond Impact
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
