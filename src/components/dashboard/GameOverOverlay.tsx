"use client";

import { useCompanyStore } from "@/store/companyStore";
import { usePlayerStore } from "@/store/playerStore";

export default function GameOverOverlay() {
  const { gameOverDay, collapseStage, peakDailyRevenue, launchedProjectIds, resetCompany } = useCompanyStore();
  const { day, stats, identity, startNewLife, identity: id, background } = usePlayerStore();

  const handleRestart = () => {
    resetCompany();
    // Reset player to new game — keeps identity, wipes stats
    startNewLife(id, background);
  };

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl">
      <div className="text-center max-w-md px-6">
        {/* Icon */}
        <div className="text-7xl mb-6">💀</div>

        <div className="text-[11px] font-black text-red-500/70 tracking-[0.3em] uppercase mb-2">Company Collapsed</div>
        <div className="text-3xl font-black text-white mb-1">{identity.name}&apos;s Venture</div>
        <div className="text-zinc-500 text-sm mb-8">
          Survived {gameOverDay ?? day} days · Stage {collapseStage} collapse
        </div>

        {/* Stats recap */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3">
            <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1">Days</div>
            <div className="text-xl font-black text-zinc-300">{gameOverDay ?? day}</div>
          </div>
          <div className="bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3">
            <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1">Peak Rev</div>
            <div className="text-xl font-black text-emerald-400">${Math.round(peakDailyRevenue)}/d</div>
          </div>
          <div className="bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3">
            <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1">Launches</div>
            <div className="text-xl font-black text-blue-400">{launchedProjectIds.length}</div>
          </div>
        </div>

        <div className="text-zinc-600 text-xs mb-8 leading-relaxed max-w-xs mx-auto">
          {stats.reputation < 20
            ? "Your reputation couldn't recover. The market moved on."
            : stats.money < 0
            ? "The cash ran out before the next milestone. Classic startup story."
            : "The pressure became too much. Even the best founders take more than one shot."}
        </div>

        <button
          onClick={handleRestart}
          className="bg-white text-black font-black px-10 py-3 rounded-xl hover:bg-zinc-100 transition-all text-sm tracking-wide"
        >
          Start Over →
        </button>
      </div>
    </div>
  );
}
