"use client";

import { useWorldStore } from "@/store/worldStore";
import { usePlayerStore } from "@/store/playerStore";
import { Newspaper, ArrowUpRight, ArrowDownRight, Globe } from "lucide-react";
import marketAssetsData from "@/data/market-assets.json";
import { MarketAsset } from "@/types/economy";

interface WorldNewsFeedProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WorldNewsFeed({ isOpen, onClose }: WorldNewsFeedProps) {
  const { newsFeed, industryTrends, currentWeek } = useWorldStore();
  const { language } = usePlayerStore();

  if (!isOpen) return null;

  const allAssets = marketAssetsData as MarketAsset[];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[1000px] h-[80vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">
        
        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/40 shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300 tracking-[0.15em] uppercase flex items-center gap-3">
              <Globe size={24} className="text-blue-500 drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
              World Hub
            </h1>
            <div className="bg-white/5 border border-white/10 text-white text-xs font-bold px-3 py-1.5 rounded-lg uppercase tracking-wider">
              Week {currentWeek}
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white cursor-pointer bg-white/5 hover:bg-white/10 p-2 rounded-full border border-white/10">
            <span className="sr-only">Close</span>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Main Content: News Feed */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-8 border-r border-white/5">
            <h2 className="text-sm font-black text-zinc-500 uppercase tracking-widest mb-6">Latest News</h2>
            <div className="flex flex-col gap-4">
              {newsFeed.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 opacity-40">
                  <Newspaper size={64} className="text-zinc-600 mb-6" strokeWidth={1} />
                  <h3 className="text-xl font-light text-white tracking-[0.2em] uppercase mb-2">No Breaking News</h3>
                  <p className="text-zinc-500 text-sm">The world is quiet. Advance days to see events unfold.</p>
                </div>
              ) : (
                newsFeed.map((item) => (
                  <div key={item.id} className="bg-black/40 border border-white/8 hover:border-white/15 transition-colors rounded-2xl p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-zinc-500 text-[10px] font-black tracking-widest uppercase">Day {item.day}</span>
                          <span className="w-1 h-1 bg-zinc-700 rounded-full"></span>
                          <span className="text-blue-400/80 text-[10px] font-black tracking-widest uppercase">{item.category}</span>
                        </div>
                        <h3 className="text-white font-black text-xl mb-2 leading-tight">
                          {item.headline[language as 'en' | 'id'] || item.headline.en}
                        </h3>
                        <p className="text-zinc-400 text-sm leading-relaxed">
                          {item.body[language as 'en' | 'id'] || item.body.en}
                        </p>
                      </div>
                      
                      {/* Impacts */}
                      {item.impacts?.marketAssetIds && Object.keys(item.impacts.marketAssetIds).length > 0 && (
                        <div className="shrink-0 flex flex-col gap-1.5 min-w-[120px] bg-white/5 p-3 rounded-xl border border-white/5">
                          <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold mb-1">Market Impact</div>
                          {Object.entries(item.impacts.marketAssetIds).map(([assetId, impact]) => {
                            const asset = allAssets.find(a => a.id === assetId);
                            if (!asset) return null;
                            const isPos = impact >= 0;
                            return (
                              <div key={assetId} className={`flex items-center gap-2 text-xs font-black px-2 py-1.5 rounded-md ${isPos ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                                {isPos ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                                {asset.ticker} {isPos ? '+' : ''}{(impact * 100).toFixed(0)}%
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sidebar: Industry Trends */}
          <div className="w-80 shrink-0 bg-black/20 p-6 overflow-y-auto custom-scrollbar">
            <h2 className="text-sm font-black text-zinc-500 uppercase tracking-widest mb-6">Industry Trends</h2>
            <div className="flex flex-col gap-3">
              {industryTrends.length === 0 ? (
                <div className="text-zinc-500 text-sm">No active trends.</div>
              ) : (
                industryTrends.map(trend => {
                  let badgeColor = "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";
                  if (['Booming', 'Growing', 'Emerging'].includes(trend.state)) {
                    badgeColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                  } else if (['Crash', 'Declining'].includes(trend.state)) {
                    badgeColor = "bg-red-500/10 text-red-400 border-red-500/20";
                  }

                  return (
                    <div key={trend.id} className="bg-black/40 border border-white/5 rounded-xl p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="text-white font-bold">{trend.industry}</h4>
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${badgeColor}`}>
                          {trend.state}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs mt-3">
                        <span className="text-zinc-500">Type: <span className="text-zinc-300 font-bold">{trend.type}</span></span>
                        <span className="text-zinc-500">Days: <span className="text-zinc-300 font-bold">{trend.daysActive}/{trend.durationDays}</span></span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
