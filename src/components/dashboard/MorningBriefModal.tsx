"use client";

import { useQuestStore } from "@/store/questStore";
import { usePlayerStore } from "@/store/playerStore";
import { useWorldStore } from "@/store/worldStore";
import { useProjectStore } from "@/store/projectStore";
import careersData from "@/data/careers.json";
import { JobDefinition } from "@/types/career";
import { Sunrise, HeartPulse, Activity, TrendingUp, Newspaper, ChevronRight, DollarSign } from "lucide-react";

export default function MorningBriefModal() {
  const { isMorningBriefOpen, closeMorningBrief, dailyQuests } = useQuestStore();
  const { day, identity, stats, activeJobs, language } = usePlayerStore();
  const { newsFeed, industryTrends } = useWorldStore();
  const { activeProjects } = useProjectStore();

  if (!isMorningBriefOpen) return null;

  // Find exact-day news, or cycle through feed so there's always something to show
  const exactNews = newsFeed.find(n => n.day === day);
  const todayNews = exactNews ?? (newsFeed.length > 0 ? newsFeed[(day - 1) % newsFeed.length] : null);
  const activeTrend = industryTrends.length > 0 ? industryTrends[0] : null;

  // Compute passive income from jobs
  const allJobs = careersData as JobDefinition[];
  const dailyJobIncome = activeJobs.reduce((sum, js) => {
    const def = allJobs.find(j => j.id === js.jobId);
    return sum + (def ? def.dailyIncome.amount : 0);
  }, 0);

  // Compute passive income from projects
  const dailyProjectRevenue = activeProjects
    .filter(p => ['Operate', 'Scale', 'Mature'].includes(p.stage))
    .reduce((sum, p) => sum + p.revenue * 0.01, 0); // approximate daily share

  // Simple mood text logic
  let moodText = "Optimistic";
  if (stats.stress > 70) moodText = "Stressed";
  else if (stats.happiness < 40) moodText = "Feeling Down";
  else if (stats.energy < 40) moodText = "Exhausted";
  else if (stats.happiness > 80) moodText = "Highly Motivated";

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-8 bg-black/90">
      <div className="w-full max-w-[800px] flex flex-col bg-zinc-900/50 backdrop-blur-3xl border border-white/10 shadow-[0_0_150px_rgba(0,0,0,1)] rounded-3xl overflow-hidden font-sans">
        
        {/* Header */}
        <div className="flex justify-between items-center px-8 py-8 border-b border-white/10 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-orange-500"></div>
          
          <div className="flex items-center gap-5 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
              <Sunrise size={28} />
            </div>
            <div>
              <div className="text-zinc-400 text-xs font-black tracking-widest uppercase mb-1">Morning Brief</div>
              <h1 className="text-3xl font-black text-white tracking-tight">Day {day}</h1>
            </div>
          </div>
          
          <div className="text-right">
            <div className="text-zinc-500 text-[10px] font-black tracking-widest uppercase mb-1">{identity.name}, {identity.age} y/o</div>
            <div className="text-white/80 font-medium">Status: <span className="text-white font-bold">{moodText}</span></div>
          </div>
        </div>

        {/* Body */}
        <div className="p-8 grid grid-cols-2 gap-8">
          
          {/* Left Column: Personal Stats */}
          <div className="flex flex-col gap-6">
            <h2 className="text-sm font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2">
              <HeartPulse size={16} /> Personal Status
            </h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-black/40 p-4 rounded-xl border border-white/5">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Cash</div>
                <div className="text-xl font-black text-emerald-400">${stats.money.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
              </div>
              <div className="bg-black/40 p-4 rounded-xl border border-white/5">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Energy</div>
                <div className="text-xl font-black text-yellow-400">{stats.energy}/100</div>
              </div>
              <div className="bg-black/40 p-4 rounded-xl border border-white/5">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Health</div>
                <div className="text-xl font-black text-rose-400">{stats.health}/100</div>
              </div>
              <div className="bg-black/40 p-4 rounded-xl border border-white/5">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Stress</div>
                <div className="text-xl font-black text-purple-400">{stats.stress}%</div>
              </div>
            </div>

            {/* Passive Income Summary */}
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl">
              <div className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <DollarSign size={14} /> Today's Passive Income
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">From Jobs</div>
                  <div className={`text-lg font-black ${dailyJobIncome >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {dailyJobIncome >= 0 ? '+' : ''}${dailyJobIncome.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">From Projects</div>
                  <div className="text-lg font-black text-blue-400">+${dailyProjectRevenue.toFixed(0)}</div>
                </div>
              </div>
            </div>

            {/* Quest Preview */}
            {dailyQuests.length > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl">
                <div className="text-[10px] font-black text-amber-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <Activity size={14} /> Today's Quests
                </div>
                <div className="space-y-2">
                  {dailyQuests.map(q => (
                    <div key={q.id} className="flex items-center justify-between">
                      <span className={`text-xs font-medium ${q.isClaimed ? 'text-zinc-600 line-through' : q.isCompleted ? 'text-emerald-400' : 'text-white/70'}`}>
                        {q.title.en || q.title.id}
                      </span>
                      <span className="text-[10px] text-amber-400 font-bold">
                        {q.reward.money ? `+$${q.reward.money}` : q.reward.energy ? `+${q.reward.energy} NRG` : '+ XP'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: World Context */}
          <div className="flex flex-col gap-6">
            <h2 className="text-sm font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2">
              <GlobeIcon /> World Context
            </h2>
            
            {/* News */}
            {todayNews ? (
              <div className="bg-black/40 p-5 rounded-2xl border border-white/5 border-l-4 border-l-blue-500">
                <div className="flex items-center gap-2 mb-2">
                  <Newspaper size={14} className="text-blue-400" />
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Breaking News</span>
                </div>
                <h3 className="text-white font-bold text-lg mb-1">{todayNews.headline[language as 'en'|'id'] || todayNews.headline.en}</h3>
                <p className="text-zinc-400 text-xs leading-relaxed line-clamp-2">{todayNews.body[language as 'en'|'id'] || todayNews.body.en}</p>
              </div>
            ) : (
              <div className="bg-black/20 p-5 rounded-2xl border border-white/5 border-l-4 border-l-zinc-700">
                <h3 className="text-zinc-500 font-medium text-sm">No breaking news today.</h3>
              </div>
            )}

            {/* Trend */}
            {activeTrend && (
              <div className="bg-black/40 p-5 rounded-2xl border border-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp size={14} className="text-emerald-400" />
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Market Trend</span>
                </div>
                <div className="flex justify-between items-center">
                  <h3 className="text-white font-bold text-md">{activeTrend.industry}</h3>
                  <span className="bg-white/10 px-2 py-0.5 rounded text-[10px] font-black uppercase text-zinc-300">
                    {activeTrend.state}
                  </span>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-6 bg-black/60 border-t border-white/5 flex justify-end">
          <button 
            onClick={closeMorningBrief}
            className="flex items-center gap-3 bg-white text-black hover:bg-zinc-200 px-8 py-3.5 rounded-xl text-sm font-black tracking-widest uppercase transition-all"
          >
            Start Day <ChevronRight size={16} strokeWidth={3} />
          </button>
        </div>

      </div>
    </div>
  );
}

function GlobeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
  )
}
