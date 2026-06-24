"use client";

import { usePlayerStore } from "@/store/playerStore";
import { LocalizedString } from "@/types/i18n";
import { X, Briefcase, Zap, Timer, ArrowRight, ShieldAlert, CheckCircle } from "lucide-react";
import opportunitiesData from "@/data/opportunities.json";
import { Opportunity } from "@/types/opportunity";

interface OpportunityBoardProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function OpportunityBoard({ isOpen, onClose }: OpportunityBoardProps) {
  const { opportunities, language, stats, modifyDiamonds, refreshOpportunities, acceptOpportunity } = usePlayerStore();
  const allOpps = opportunitiesData as Opportunity[];

  if (!isOpen) return null;

  const getLocalizedText = (textObj: LocalizedString, lang: string): string => {
    if (!textObj) return "";
    return textObj[lang as keyof LocalizedString] || textObj.en || "";
  };

  // Convert the active opportunities object into an array for rendering
  const activeOppsList = Object.values(opportunities)
    .filter(opp => opp.status === 'Available')
    .map(stateOpp => {
      const def = allOpps.find(o => o.id === stateOpp.opportunityId);
      return { ...def, state: stateOpp } as Opportunity & { state: any };
    })
    .filter(opp => opp.id !== undefined); // Ensure definition exists

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[1200px] h-[80vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">
        
        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/20 relative z-20">
          <div className="flex items-center gap-6">
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-200 tracking-[0.2em] uppercase flex items-center gap-3 drop-shadow-md">
              <Briefcase size={24} className="text-blue-500 drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
              Opportunity <span className="font-light text-white ml-2">Board</span>
            </h1>
            
            <button 
              onClick={() => {
                if ((stats.diamonds || 0) >= 100) {
                  modifyDiamonds(-100);
                  refreshOpportunities();
                } else {
                  alert("Not enough Diamonds!");
                }
              }}
              className="flex items-center gap-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-500 px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-colors"
            >
              Refresh (100 <Zap size={12} className="fill-amber-500" />)
            </button>
          </div>

          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors cursor-pointer bg-white/5 hover:bg-white/10 p-2 rounded-full border border-white/10 shadow-inner">
            <X size={24} strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 p-8 overflow-y-auto custom-scrollbar relative">
          <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-transparent pointer-events-none"></div>
          
          <div className="grid grid-cols-3 gap-6 relative z-10">
            {activeOppsList.length === 0 ? (
              <div className="col-span-3 flex flex-col items-center justify-center py-32 opacity-50">
                <ShieldAlert size={64} className="text-zinc-600 mb-6" strokeWidth={1} />
                <h3 className="text-2xl font-light text-white tracking-[0.2em] uppercase mb-2">No Opportunities</h3>
                <p className="text-zinc-500">Keep exploring and building to unlock new paths.</p>
              </div>
            ) : (
              activeOppsList.map((opp, idx) => (
                <div key={idx} className="bg-black/40 border border-white/10 rounded-2xl p-6 flex flex-col relative overflow-hidden group hover:border-blue-500/50 transition-colors shadow-lg">
                  {/* Card Glow */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-[40px] pointer-events-none group-hover:bg-blue-500/20 transition-all"></div>
                  
                  {/* Category & Timer */}
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="bg-blue-500/20 text-blue-400 text-[10px] font-black tracking-widest uppercase px-3 py-1 rounded-lg border border-blue-500/20">
                      {opp.category}
                    </div>
                    <div className="flex items-center gap-1.5 text-amber-500 bg-amber-500/10 px-2 py-1 rounded-md text-[10px] font-bold uppercase">
                      <Timer size={12} />
                      {opp.state.daysRemaining} Days
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-white mb-2 leading-tight relative z-10 drop-shadow-md">
                    {getLocalizedText(opp.title, language)}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-6 flex-1 relative z-10">
                    {getLocalizedText(opp.description, language)}
                  </p>

                  <div className="mt-auto relative z-10">
                    {opp.state.status === 'Accepted' ? (
                      <div className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 py-3 rounded-xl text-xs font-bold tracking-widest uppercase flex items-center justify-center gap-2">
                        <CheckCircle size={14} /> Accepted
                      </div>
                    ) : (
                      <button
                        onClick={() => acceptOpportunity(opp.id!)}
                        className="w-full bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/30 text-blue-300 py-3 rounded-xl text-xs font-bold tracking-widest uppercase transition-all shadow-lg flex items-center justify-center gap-2"
                      >
                        Apply Now <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
