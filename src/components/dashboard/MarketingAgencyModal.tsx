"use client";

import { useState } from "react";
import { usePlayerStore } from "@/store/playerStore";
import { useProjectStore } from "@/store/projectStore";

type Phase = 'greeting' | 'select_project' | 'negotiation' | 'success';

export default function MarketingAgencyModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { identity, stats, modifyMoney } = usePlayerStore();
  const { activeProjects, boostProject } = useProjectStore();

  const [phase, setPhase] = useState<Phase>('greeting');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  if (!isOpen) return null;

  const STICKER_FILTER = "drop-shadow(2px 0 0 white) drop-shadow(-2px 0 0 white) drop-shadow(0 2px 0 white) drop-shadow(0 -2px 0 white) drop-shadow(0 15px 25px rgba(0,0,0,0.6))";

  const eligibleProjects = activeProjects.filter(p => ['Operate', 'Scale', 'Mature'].includes(p.stage) && !p.isMarketed);
  const selectedProject = activeProjects.find(p => p.id === selectedProjectId);

  // Price calculation
  const projectRevenue = selectedProject?.revenue || 0;
  const projectUsers = selectedProject?.users || 0;
  const boostPrice = Math.max(1000, projectRevenue * 20); // Base $1000 or 20x daily revenue
  const bonusUsers = Math.floor(Math.max(100, projectUsers * 0.25));
  const bonusRevenue = Math.floor(Math.max(20, projectRevenue * 0.15));

  const handleStartNegotiation = () => {
    if (selectedProject) setPhase('negotiation');
  };

  const handleAcceptDeal = () => {
    if (selectedProject && stats.money >= boostPrice) {
      modifyMoney(-boostPrice);
      boostProject(selectedProject.id, bonusRevenue, bonusUsers);
      setPhase('success');
    }
  };

  const handleClose = () => {
    setPhase('greeting');
    setSelectedProjectId('');
    onClose();
  };

  const renderContent = () => {
    if (phase === 'greeting') {
      return (
        <>
          <div className="text-[#18180f]/80 text-[18px] leading-relaxed font-medium mb-8 pr-12">
            "Welcome to the Creative Marketing Agency! Want to scale your project to the moon with our premium campaigns?"
          </div>
          <div className="flex flex-col gap-2 mt-4">
            <button
              onClick={() => setPhase('select_project')}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">Yes, let's talk about boosting my project.</span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
            <button
              onClick={handleClose}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">Not right now. (Leave)</span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
          </div>
        </>
      );
    }

    if (phase === 'select_project') {
      return (
        <>
          <div className="text-[#18180f]/80 text-[18px] leading-relaxed font-medium mb-6 pr-12">
            "Excellent choice. Which of your launched projects would you like us to review for a campaign?"
          </div>
          
          <div className="mb-6">
            <label className="block text-[#18180f] font-bold mb-2">Select a Launched Project:</label>
            {eligibleProjects.length > 0 ? (
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full bg-[#e5dec9] text-[#18180f] font-semibold border-2 border-[#18180f]/20 rounded-[16px] p-4 outline-none focus:border-[#18180f]"
              >
                <option value="" disabled>-- Select a project --</option>
                {eligibleProjects.map(p => (
                  <option key={p.id} value={p.id}>{p.customName || p.templateId} (${p.revenue}/day)</option>
                ))}
              </select>
            ) : (
              <div className="p-4 bg-red-100 text-red-700 rounded-[16px] font-medium border border-red-200">
                You don't have any launched projects that are eligible for marketing right now.
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={handleStartNegotiation}
              disabled={!selectedProjectId}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9] disabled:opacity-50 disabled:pointer-events-none"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">Review this project for pricing</span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
            <button
              onClick={() => setPhase('greeting')}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">Actually, nevermind. (Back)</span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
          </div>
        </>
      );
    }

    if (phase === 'negotiation') {
      const canAfford = stats.money >= boostPrice;
      return (
        <>
          <div className="text-[#18180f]/80 text-[18px] leading-relaxed font-medium mb-6 pr-12">
            "Hmm, let's see... <strong>{selectedProject?.customName || selectedProject?.templateId}</strong> is generating ${projectRevenue}/day with {projectUsers} users."
            <br/><br/>
            "Based on your current traction, I can run a massive campaign that will bring in roughly <strong>+{bonusUsers} users</strong> and <strong>+${bonusRevenue}/day</strong>."
            <br/><br/>
            "Our agency fee for this campaign is <strong>${boostPrice.toLocaleString()}</strong>. Do we have a deal?"
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={handleAcceptDeal}
              disabled={!canAfford}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9] disabled:opacity-50 disabled:pointer-events-none"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">
                  {canAfford ? "Deal! Take my money." : "I don't have enough money for this..."}
                </span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
            <button
              onClick={() => setPhase('select_project')}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">That's too expensive. (Back)</span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
          </div>
        </>
      );
    }

    if (phase === 'success') {
      return (
        <>
          <div className="text-[#18180f]/80 text-[18px] leading-relaxed font-medium mb-8 pr-12">
            "Fantastic! It's a pleasure doing business with you. We'll start rolling out the ads and influencer campaigns immediately. Watch your metrics grow!"
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={handleClose}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">Thanks! (Leave)</span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
          </div>
        </>
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none pb-[12vh]">
      <div className="absolute inset-0 pointer-events-auto transition-opacity" onClick={handleClose} />
      
      <img
        src="/images/NPC Creative Agency Marketing/Creative Agency Marketing.svg"
        alt="Marketing Agent"
        className="absolute object-contain object-bottom z-0"
        style={{
          bottom: "-65%",
          left: "60%",
          height: "150%",
          opacity: 1,
          transform: "translateX(-50%)",
          pointerEvents: "auto",
          filter: STICKER_FILTER,
        }}
        draggable={false}
      />

      <div className="relative z-10 w-full max-w-[850px] mb-8 animate-fade-in-up pointer-events-auto">

        
        <div 
          className="relative rounded-[40px] px-10 py-8 shadow-[0_12px_48px_rgba(0,0,0,0.5)] border-4 border-[#e5dec9] w-full"
          style={{ background: "#f0ead8", minHeight: "150px" }}
        >
          <div className="absolute -top-4 left-8">
            <span className="bg-[#18180f] text-[#f0ead8] text-[13px] font-black px-4 py-1.5 rounded-full tracking-wide shadow">
              Marketing Agent
            </span>
          </div>

          {renderContent()}
        </div>
      </div>
    </div>
  );
}
