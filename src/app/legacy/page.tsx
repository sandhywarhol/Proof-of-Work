"use client";

import { usePlayerStore } from "@/store/playerStore";
import { useProjectStore } from "@/store/projectStore";
import { useRouter } from "next/navigation";
import { ArrowLeft, Award, Briefcase, Building, ChevronRight, Coins, Heart, Star, Target, Users } from "lucide-react";

export default function LegacyPage() {
  const router = useRouter();
  const { identity, stats, day, relationships, activeJobs, eventHistory, portfolio } = usePlayerStore();
  const { activeProjects, archivedProjects } = useProjectStore();

  const allProjects = [...activeProjects, ...archivedProjects];
  const launchedProjects = allProjects.filter(p => ['Operate', 'Scale', 'Mature', 'Archived'].includes(p.stage));
  
  // Calculate Proof Score loosely based on achievements
  const proofScore = 
    (launchedProjects.length * 1000) + 
    (Object.keys(relationships).length * 100) +
    Math.floor(stats.reputation * 10) +
    (stats.money > 100000 ? 500 : 0);

  const topRelationship = Object.values(relationships).sort((a, b) => (b.trust + b.respect) - (a.trust + a.respect))[0];

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans overflow-x-hidden relative">
      {/* Background Graphic */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/20 via-black to-black z-0 pointer-events-none"></div>
      
      <div className="relative z-10 w-full max-w-4xl mx-auto px-8 py-16">
        
        {/* Header */}
        <div className="text-center mb-16 animate-fade-in-up">
          <h2 className="text-amber-500 font-black tracking-[0.4em] uppercase text-sm mb-4">Your Proof of Work</h2>
          <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 mb-6 drop-shadow-[0_0_20px_rgba(251,191,36,0.3)]">
            {identity.name || "Unknown"}
          </h1>
          <p className="text-zinc-400 text-lg font-medium tracking-wide">
            Day {day} • Age {identity.age} • {identity.gender}
          </p>
        </div>

        {/* Proof Score Card */}
        <div className="bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20 rounded-3xl p-10 mb-8 flex flex-col md:flex-row items-center justify-between shadow-[0_0_50px_rgba(251,191,36,0.05)]">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Award className="text-amber-400" size={24} />
              <h3 className="text-amber-400 font-bold uppercase tracking-widest text-sm">Total Proof Score</h3>
            </div>
            <p className="text-zinc-400 text-sm max-w-md">This score represents the tangible impact you've left on the world through projects, connections, and wealth.</p>
          </div>
          <div className="text-6xl font-black text-white mt-6 md:mt-0 drop-shadow-md">
            {proofScore.toLocaleString()}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          
          {/* Wealth Summary */}
          <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md">
            <h3 className="flex items-center gap-3 text-white font-bold tracking-widest uppercase mb-6">
              <Coins className="text-emerald-400" size={20} /> Wealth Summary
            </h3>
            <div className="space-y-6">
              <div>
                <div className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1">Liquid Cash</div>
                <div className="text-3xl font-black text-emerald-400">${stats.money.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
              </div>
              <div className="pt-4 border-t border-white/5">
                <div className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1">Portfolio Assets</div>
                <div className="text-xl font-bold text-white">{Object.keys(portfolio).length} Investments</div>
              </div>
            </div>
          </div>

          {/* Project Summary */}
          <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md">
            <h3 className="flex items-center gap-3 text-white font-bold tracking-widest uppercase mb-6">
              <Building className="text-blue-400" size={20} /> Life Work
            </h3>
            <div className="space-y-6">
              <div>
                <div className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1">Projects Launched</div>
                <div className="text-3xl font-black text-blue-400">{launchedProjects.length}</div>
              </div>
              <div className="pt-4 border-t border-white/5">
                <div className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1">Events Experienced</div>
                <div className="text-xl font-bold text-white">{eventHistory.length} Milestones</div>
              </div>
            </div>
          </div>

          {/* Network Summary */}
          <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md md:col-span-2">
            <h3 className="flex items-center gap-3 text-white font-bold tracking-widest uppercase mb-6">
              <Users className="text-rose-400" size={20} /> Network Impact
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <div className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1">Total Connections</div>
                <div className="text-2xl font-black text-rose-400">{Object.keys(relationships).length}</div>
              </div>
              {topRelationship && (
                <div className="md:col-span-2 bg-black/30 p-4 rounded-2xl border border-white/5 flex items-center justify-between">
                  <div>
                    <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1">Strongest Bond</div>
                    <div className="text-lg font-bold text-white">{topRelationship.npcId.replace('npc_', 'NPC ')}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-rose-400 font-black">{Math.floor((topRelationship.trust + topRelationship.respect) / 2)}%</div>
                    <div className="text-zinc-500 text-[10px] uppercase tracking-wider">Avg Score</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col items-center justify-center pt-8 pb-20 border-t border-white/10">
          <p className="text-zinc-500 mb-8 text-center max-w-lg leading-relaxed">
            Your journey doesn't end here unless you choose it to. You can continue building your legacy, changing careers, or influencing the world.
          </p>
          <button 
            onClick={() => router.push('/dashboard')}
            className="flex items-center gap-3 bg-amber-500 hover:bg-amber-400 text-black px-10 py-5 rounded-full font-black tracking-widest uppercase transition-all shadow-[0_0_30px_rgba(251,191,36,0.3)] hover:shadow-[0_0_50px_rgba(251,191,36,0.5)]"
          >
            Continue Journey <ChevronRight size={20} strokeWidth={3} />
          </button>
        </div>

      </div>
    </div>
  );
}
