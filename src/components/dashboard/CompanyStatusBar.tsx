"use client";

import { useCompanyStore } from "@/store/companyStore";
import { COLLAPSE_STAGE_INFO, FUNDING_STAGE_CONFIG } from "@/types/company";
import { TrendingUp, AlertTriangle, Zap } from "lucide-react";

const STAGE_COLORS: Record<string, string> = {
  bootstrap: "text-zinc-400 border-zinc-600/40 bg-zinc-800/40",
  seed:      "text-blue-400 border-blue-500/30 bg-blue-500/10",
  series_a:  "text-violet-400 border-violet-500/30 bg-violet-500/10",
  series_b:  "text-amber-400 border-amber-500/30 bg-amber-500/10",
  ipo_ready: "text-emerald-400 border-emerald-500/40 bg-emerald-500/15",
  exited:    "text-yellow-300 border-yellow-400/40 bg-yellow-400/15",
};

const COLLAPSE_DOT: Record<number, string> = {
  0: "bg-emerald-500",
  1: "bg-yellow-400",
  2: "bg-amber-500",
  3: "bg-red-500",
  4: "bg-red-600 animate-pulse",
};

function fmtVal(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`;
  return `$${Math.round(n)}`;
}

export default function CompanyStatusBar() {
  const {
    fundingStage, valuation, collapseStage, collapseDaysAtStage,
    ipoAvailable, currentDailyRevenue, launchedProjectIds,
  } = useCompanyStore();

  const stageConfig  = FUNDING_STAGE_CONFIG[fundingStage];
  const collapseInfo = COLLAPSE_STAGE_INFO[collapseStage];
  const stageColor   = STAGE_COLORS[fundingStage] ?? STAGE_COLORS.bootstrap;

  return (
    <div className="flex items-center gap-3 px-6 py-1.5 bg-black/25 border-b border-white/[0.03] backdrop-blur-sm">

      {/* Funding stage badge */}
      <div className={`flex items-center gap-1.5 border rounded px-2 py-0.5 ${stageColor}`}>
        <TrendingUp size={9} />
        <span className="text-[9px] font-black uppercase tracking-widest">{stageConfig.label}</span>
      </div>

      {/* Valuation */}
      <div className="flex items-center gap-1">
        <span className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">Valuation</span>
        <span className="text-[10px] font-black text-white/70">{fmtVal(valuation)}</span>
      </div>

      <div className="h-3 w-px bg-white/[0.08]" />

      {/* Daily revenue */}
      <div className="flex items-center gap-1">
        <span className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">Rev/day</span>
        <span className="text-[10px] font-black text-emerald-400/80">${Math.round(currentDailyRevenue)}</span>
      </div>

      {/* Launched projects */}
      <div className="flex items-center gap-1">
        <span className="text-[9px] text-zinc-600 font-bold">🚀</span>
        <span className="text-[10px] font-black text-white/60">{launchedProjectIds.length}</span>
      </div>

      <div className="flex-1" />

      {/* IPO available */}
      {ipoAvailable && (
        <div className="flex items-center gap-1.5 border border-emerald-400/40 bg-emerald-500/10 rounded px-2 py-0.5 animate-pulse">
          <Zap size={9} className="text-emerald-400" />
          <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">IPO Ready</span>
        </div>
      )}

      {/* Collapse health */}
      <div className="flex items-center gap-1.5">
        {collapseStage > 0 && (
          <AlertTriangle size={9} className={
            collapseStage >= 3 ? "text-red-400" : collapseStage === 2 ? "text-amber-400" : "text-yellow-400"
          } />
        )}
        <div className={`w-1.5 h-1.5 rounded-full ${COLLAPSE_DOT[collapseStage]}`} />
        <span className="text-[9px] text-zinc-600 font-bold">{collapseInfo.label}</span>
        {collapseStage > 0 && (
          <span className="text-[8px] text-zinc-700">d{collapseDaysAtStage}</span>
        )}
      </div>
    </div>
  );
}
