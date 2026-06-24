"use client";

import { useState } from "react";
import { usePlayerStore } from "@/store/playerStore";
import { LocalizedString } from "@/types/i18n";
import { X, Briefcase, Zap, Banknote, ShieldAlert, CheckCircle2, Lock, Monitor, Compass, GraduationCap, Coffee } from "lucide-react";
import careersData from "@/data/careers.json";
import { JobDefinition, CareerCategory } from "@/types/career";
import { eventEngine } from "@/services/eventEngine";

interface CareerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CareerModal({ isOpen, onClose }: CareerModalProps) {
  const { activeJobs, language, stats, applyForJob, quitJob } = usePlayerStore();
  const [activeTab, setActiveTab] = useState<'my-jobs' | 'job-market'>('my-jobs');
  const allJobs = careersData as JobDefinition[];

  if (!isOpen) return null;

  const getLocalizedText = (textObj: LocalizedString, lang: string): string => {
    if (!textObj) return "";
    return textObj[lang as keyof LocalizedString] || textObj.en || "";
  };

  const getCategoryIcon = (category: CareerCategory) => {
    switch (category) {
      case "Technology": return <Monitor size={18} />;
      case "Web3": return <Compass size={18} />;
      case "Corporate": return <Briefcase size={18} />;
      case "Service": return <Coffee size={18} />;
      default: return <GraduationCap size={18} />;
    }
  };

  const myJobDefs = activeJobs.map(aj => allJobs.find(j => j.id === aj.jobId)).filter(j => j !== undefined) as JobDefinition[];
  const marketJobs = allJobs.filter(j => !activeJobs.find(aj => aj.jobId === j.id));

  // Burnout warning logic
  const totalEnergyDrain = myJobDefs.reduce((sum, job) => sum + job.dailyEnergyCost, 0);
  const isBurnoutRisk = (50 - totalEnergyDrain) + stats.energy < 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[1200px] h-[85vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">
        
        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/40 relative z-20">
          <div className="flex items-center gap-6">
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200 tracking-[0.2em] uppercase flex items-center gap-3 drop-shadow-md">
              <Briefcase size={24} className="text-emerald-500 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              Career <span className="font-light text-white ml-2">Center</span>
            </h1>

            {/* Tabs */}
            <div className="flex bg-black/50 rounded-xl p-1 border border-white/5">
              <button 
                onClick={() => setActiveTab('my-jobs')}
                className={`px-6 py-2 rounded-lg text-sm font-bold tracking-wider transition-all ${activeTab === 'my-jobs' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                My Jobs
              </button>
              <button 
                onClick={() => setActiveTab('job-market')}
                className={`px-6 py-2 rounded-lg text-sm font-bold tracking-wider transition-all ${activeTab === 'job-market' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Job Market
              </button>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors cursor-pointer bg-white/5 hover:bg-white/10 p-2 rounded-full border border-white/10 shadow-inner">
            <X size={24} strokeWidth={2} />
          </button>
        </div>

        {/* Burnout Warning Banner */}
        {isBurnoutRisk && activeTab === 'my-jobs' && (
          <div className="bg-red-500/20 border-b border-red-500/30 px-8 py-3 flex items-center gap-3 text-red-200">
            <ShieldAlert size={20} className="text-red-500" />
            <p className="text-sm font-medium">
              <strong className="text-red-400">WARNING: BURNOUT RISK!</strong> Your total daily energy drain ({totalEnergyDrain} NRG) exceeds your recovery rate. You will suffer severe penalties tomorrow if you don't quit a job.
            </p>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 p-8 overflow-y-auto custom-scrollbar relative">
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent pointer-events-none"></div>
          
          <div className="grid grid-cols-3 gap-6 relative z-10">
            {activeTab === 'my-jobs' && (
              myJobDefs.length === 0 ? (
                <div className="col-span-3 flex flex-col items-center justify-center py-32 opacity-50">
                  <Briefcase size={64} className="text-zinc-600 mb-6" strokeWidth={1} />
                  <h3 className="text-2xl font-light text-white tracking-[0.2em] uppercase mb-2">Unemployed</h3>
                  <p className="text-zinc-500">Check the Job Market to find opportunities.</p>
                </div>
              ) : (
                myJobDefs.map((job) => (
                  <div key={job.id} className="bg-black/40 border border-emerald-500/30 rounded-2xl p-6 flex flex-col relative overflow-hidden group shadow-lg">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-[40px] pointer-events-none"></div>
                    
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-md text-[10px] font-bold uppercase border border-emerald-500/20">
                        {getCategoryIcon(job.category)}
                        {job.category}
                      </div>
                      <div className="text-zinc-500 text-[10px] font-black tracking-widest uppercase">
                        {job.employmentType}
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-1 leading-tight relative z-10 drop-shadow-md">
                      {getLocalizedText(job.title, language)}
                    </h3>
                    <p className="text-sm text-zinc-400 mb-6 font-medium">{job.companyName}</p>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3 mb-6 relative z-10">
                      <div className="bg-white/5 border border-white/10 rounded-xl p-3 flex flex-col items-center justify-center">
                        <Banknote size={20} className="text-emerald-400 mb-1" />
                        <span className="text-xs text-zinc-500 uppercase tracking-wider font-bold mb-1">Income/Day</span>
                        <span className="text-white font-bold">${job.dailyIncome.amount.toLocaleString()}</span>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-xl p-3 flex flex-col items-center justify-center">
                        <Zap size={20} className="text-yellow-400 mb-1" />
                        <span className="text-xs text-zinc-500 uppercase tracking-wider font-bold mb-1">Drain/Day</span>
                        <span className="text-yellow-400 font-bold">-{job.dailyEnergyCost} NRG</span>
                      </div>
                    </div>

                    <div className="mt-auto relative z-10">
                      <button 
                        onClick={() => quitJob(job.id)}
                        className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 py-3 rounded-xl text-xs font-bold tracking-widest uppercase transition-all shadow-lg flex items-center justify-center gap-2"
                      >
                        Quit Job
                      </button>
                    </div>
                  </div>
                ))
              )
            )}

            {activeTab === 'job-market' && (
              marketJobs.map((job) => {
                const state = usePlayerStore.getState();
                const isMet = eventEngine.checkRequirements(job.requirements, state);

                return (
                  <div key={job.id} className={`bg-black/40 border border-white/10 rounded-2xl p-6 flex flex-col relative overflow-hidden group shadow-lg transition-colors ${!isMet ? 'opacity-70 grayscale-[50%]' : 'hover:border-emerald-500/50'}`}>
                    
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div className="flex items-center gap-2 text-zinc-300 bg-white/10 px-2 py-1 rounded-md text-[10px] font-bold uppercase border border-white/10">
                        {getCategoryIcon(job.category)}
                        {job.category}
                      </div>
                      <div className="text-zinc-500 text-[10px] font-black tracking-widest uppercase">
                        {job.employmentType}
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-1 leading-tight relative z-10 drop-shadow-md">
                      {getLocalizedText(job.title, language)}
                    </h3>
                    <p className="text-sm text-zinc-400 mb-4 font-medium">{job.companyName}</p>

                    <p className="text-xs text-zinc-500 mb-6 line-clamp-2">
                      {getLocalizedText(job.description, language)}
                    </p>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3 mb-6 relative z-10">
                      <div className="bg-white/5 border border-white/10 rounded-xl p-2 flex flex-col items-center justify-center">
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-1">Income</span>
                        <span className="text-emerald-400 font-bold text-sm">${job.dailyIncome.amount.toLocaleString()}</span>
                      </div>
                      <div className="bg-white/5 border border-white/10 rounded-xl p-2 flex flex-col items-center justify-center">
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold mb-1">Drain</span>
                        <span className="text-yellow-400 font-bold text-sm">-{job.dailyEnergyCost} NRG</span>
                      </div>
                    </div>

                    {!isMet && (
                      <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-widest p-2 text-center rounded-lg mb-4 flex items-center justify-center gap-2">
                        <Lock size={12} /> Requirements Not Met
                      </div>
                    )}

                    <div className="mt-auto relative z-10">
                      <button 
                        disabled={!isMet}
                        onClick={() => applyForJob(job.id)}
                        className={`w-full py-3 rounded-xl text-xs font-bold tracking-widest uppercase transition-all shadow-lg flex items-center justify-center gap-2 ${
                          isMet 
                            ? 'bg-emerald-500/20 hover:bg-emerald-500/40 border border-emerald-500/30 text-emerald-300' 
                            : 'bg-zinc-800/50 border border-zinc-700 text-zinc-600 cursor-not-allowed'
                        }`}
                      >
                        {isMet ? 'Apply For Job' : 'Locked'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
