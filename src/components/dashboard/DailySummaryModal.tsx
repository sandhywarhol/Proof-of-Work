"use client";

import { useDailyLogStore } from "@/store/dailyLogStore";
import { usePlayerStore } from "@/store/playerStore";
import { useProjectEventStore } from "@/store/projectEventStore";
import { CalendarDays, DollarSign, Activity, Battery, CheckCircle2, ChevronRight, MoonStar } from "lucide-react";

const CATEGORY_COLOR: Record<string, string> = {
  money:    "text-emerald-400",
  project:  "text-blue-400",
  npc:      "text-violet-400",
  company:  "text-amber-400",
  personal: "text-rose-400",
};

export function DailySummaryModal() {
  const { entries, showSummary, dismissSummary } = useDailyLogStore();
  const activeEvent    = usePlayerStore((state) => state.activeEvent);
  const projectQueue   = useProjectEventStore((state) => state.queue);

  // Project events (investor, viral, incident) take priority — show summary after they're handled
  if (!showSummary || activeEvent || projectQueue.length > 0) return null;

  const entry = entries[entries.length - 1];
  if (!entry) return null;

  const moneySign  = entry.moneyDelta >= 0 ? "+" : "";
  const stressSign = entry.stressDelta > 0 ? "+" : "";
  const energySign = entry.energyDelta > 0 ? "+" : "";

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm pointer-events-auto">
      <div className="w-full max-w-xl bg-gradient-to-b from-slate-900 to-black border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.8)] rounded-3xl overflow-hidden flex flex-col relative font-sans">
        
        {/* Decorative background effects */}
        <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-indigo-500/10 to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <MoonStar size={120} />
        </div>

        {/* Header */}
        <div className="px-8 pt-8 pb-6 border-b border-white/5 relative z-10 flex items-center justify-between">
          <div>
            <div className="text-indigo-400 font-black text-[10px] uppercase tracking-[0.2em] mb-1 flex items-center gap-2">
              <CalendarDays size={12} /> End of Day Report
            </div>
            <h2 className="text-3xl font-black text-white tracking-tight">
              Day {entry.day - 1} Summary
            </h2>
          </div>
          <button
            onClick={dismissSummary}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition-all shadow-[0_0_20px_rgba(79,70,229,0.3)]"
          >
            Start Day {entry.day} <ChevronRight size={16} />
          </button>
        </div>

        {/* Stat deltas */}
        <div className="grid grid-cols-3 divide-x divide-white/5 bg-black/40 border-b border-white/5 relative z-10">
          <div className="p-6 flex flex-col items-center justify-center text-center">
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center mb-2">
              <DollarSign size={16} className="text-emerald-400" />
            </div>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Net Money</p>
            <p className={`text-xl font-black ${entry.moneyDelta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {moneySign}${Math.abs(Math.round(entry.moneyDelta)).toLocaleString()}
            </p>
          </div>

          <div className="p-6 flex flex-col items-center justify-center text-center">
            <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center mb-2">
              <Activity size={16} className="text-amber-400" />
            </div>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Stress</p>
            <p className={`text-xl font-black ${entry.stressDelta <= 0 ? "text-emerald-400" : "text-amber-400"}`}>
              {stressSign}{Math.round(entry.stressDelta)}
            </p>
          </div>

          <div className="p-6 flex flex-col items-center justify-center text-center">
            <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center mb-2">
              <Battery size={16} className="text-blue-400" />
            </div>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Energy</p>
            <p className={`text-xl font-black ${entry.energyDelta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {energySign}{Math.round(entry.energyDelta)}
            </p>
          </div>
        </div>

        {/* Event list */}
        <div className="p-8 bg-zinc-950/50 relative z-10">
          <h3 className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-4">Daily Logs & Activity</h3>
          
          {entry.events.length > 0 ? (
            <ul className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
              {entry.events.map((ev, i) => (
                <li key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.02]">
                  <div className="text-lg mt-0.5 opacity-80">{ev.icon}</div>
                  <div className={`${CATEGORY_COLOR[ev.category] ?? "text-zinc-300"} text-sm leading-relaxed font-medium`}>
                    {ev.text}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 opacity-50">
              <CheckCircle2 size={32} className="text-zinc-600 mb-3" />
              <p className="text-zinc-400 text-sm font-medium">A quiet day — nothing notable happened.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
