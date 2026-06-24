"use client";

import { useCompanyStore } from "@/store/companyStore";
import { usePlayerStore } from "@/store/playerStore";

function fmtVal(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`;
  return `$${Math.round(n)}`;
}

export default function GameWonOverlay() {
  const {
    exitValuation, exitDay, launchedProjectIds,
    peakDailyRevenue, totalRevenueAllTime, resetCompany,
  } = useCompanyStore();
  const { identity, day, stats, startNewLife, background } = usePlayerStore();

  const handleNewGame = () => {
    resetCompany();
    startNewLife(identity, background);
  };

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-xl">
      {/* Subtle gold shimmer bg */}
      <div className="absolute inset-0 bg-gradient-radial from-amber-500/10 via-transparent to-transparent pointer-events-none" />

      <div className="text-center max-w-lg px-6 relative">
        {/* Trophy */}
        <div className="text-7xl mb-2">🏆</div>
        <div className="text-6xl mb-6">🚀</div>

        <div className="text-[11px] font-black text-amber-400/80 tracking-[0.3em] uppercase mb-2">
          IPO Complete
        </div>
        <div className="text-4xl font-black text-white mb-1">{identity.name}</div>
        <div className="text-lg text-amber-300 font-bold mb-8">
          Took the company public after {exitDay ?? day} days.
        </div>

        {/* Exit stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-5 py-4">
            <div className="text-[9px] text-amber-600 font-black uppercase tracking-widest mb-1">Exit Valuation</div>
            <div className="text-2xl font-black text-amber-400">{fmtVal(exitValuation ?? 0)}</div>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-5 py-4">
            <div className="text-[9px] text-emerald-600 font-black uppercase tracking-widest mb-1">Total Revenue</div>
            <div className="text-2xl font-black text-emerald-400">{fmtVal(totalRevenueAllTime)}</div>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl px-5 py-4">
            <div className="text-[9px] text-blue-600 font-black uppercase tracking-widest mb-1">Projects Launched</div>
            <div className="text-2xl font-black text-blue-400">{launchedProjectIds.length}</div>
          </div>
          <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-5 py-4">
            <div className="text-[9px] text-purple-600 font-black uppercase tracking-widest mb-1">Peak Rev/day</div>
            <div className="text-2xl font-black text-purple-400">${Math.round(peakDailyRevenue)}</div>
          </div>
        </div>

        <div className="text-zinc-500 text-xs mb-8 leading-relaxed">
          Reputation {Math.round(stats.reputation)} · {exitDay ?? day} in-game days · The story doesn&apos;t end here.
        </div>

        <div className="flex gap-3 justify-center">
          <button
            onClick={handleNewGame}
            className="bg-white text-black font-black px-8 py-3 rounded-xl hover:bg-zinc-100 transition-all text-sm"
          >
            New Game →
          </button>
        </div>
      </div>
    </div>
  );
}
