"use client";

import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useProjectEventStore, ProjectGameEvent } from "@/store/projectEventStore";
import { useProjectStore } from "@/store/projectStore";
import { usePlayerStore } from "@/store/playerStore";

// Same sticker filter for visual consistency
const STICKER_FILTER = "drop-shadow(0px 0px 0px rgba(255,255,255,1)) drop-shadow(0px 0px 2px rgba(255,255,255,1)) drop-shadow(0px 0px 4px rgba(255,255,255,1)) drop-shadow(0px 0px 6px rgba(255,255,255,0.5))";

export default function ProjectEventModal() {
  const [mounted, setMounted] = useState(false);
  const queue = useProjectEventStore(state => state.queue);
  const dismissCurrent = useProjectEventStore(state => state.dismissCurrent);
  
  const event = queue[0] as ProjectGameEvent | undefined;
  
  const { activeProjects } = useProjectStore();
  const { identity, stats } = usePlayerStore();
  
  // Find project and team member
  const project = useMemo(() => {
    if (!event) return null;
    return activeProjects.find(p => p.id === event.projectId) || null;
  }, [event, activeProjects]);
  
  const reportingWorker = useMemo(() => {
    if (!project || project.team.length === 0) return null;
    const humanTeam = project.team.filter(m => m.type === 'Human' && m.avatar);
    if (humanTeam.length === 0) return null;
    // Pick a random worker based on event ID to keep it stable
    const idx = event ? event.id.length % humanTeam.length : 0;
    return humanTeam[idx];
  }, [project, event]);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !event) return null;

  // Defaults if no worker
  const workerSrc = reportingWorker?.avatar || "/images/NPC Friend/NPC Friend.svg";
  const workerName = reportingWorker?.name || "Project Assistant";
  const playerSrc = identity?.characterUrl || "/images/Default Character/Default character.svg";

  // Render content based on event type
  let dialogText = "";
  let choices: { label: string; costMoney?: number; costEnergy?: number; onSelect: () => void; danger?: boolean; highlight?: boolean }[] = [];

  const handleApplyViral = (days: number) => {
    useProjectStore.setState(state => ({
      activeProjects: state.activeProjects.map(p => 
        p.id === event.projectId 
          ? { ...p, viralUntilDay: usePlayerStore.getState().day + days, users: p.users + (days > 1 ? 15000 : 5000) } 
          : p
      )
    }));
    dismissCurrent();
  };

  const handleAcceptInvestor = () => {
    usePlayerStore.getState().modifyMoney(event.potentialAmount || 0);
    useProjectStore.setState(state => ({
      activeProjects: state.activeProjects.map(p => 
        p.id === event.projectId 
          ? { ...p, fundedUntilDay: usePlayerStore.getState().day + 14, reputation: p.reputation + 10 } 
          : p
      )
    }));
    dismissCurrent();
  };

  const handleResolveIncident = () => {
    if (event.incident) {
      useProjectStore.getState().resolveIncident(event.projectId, event.incident.id);
    }
    dismissCurrent();
  };

  if (event.type === 'viral') {
    dialogText = `Boss! Our project "${event.projectName}" is going totally viral on social media! Traffic is spiking like crazy!\n\nShould we scale up the servers to capture all these users, or just let it ride and hope it doesn't crash?`;
    choices = [
      {
        label: "Scale Servers to Capture Traffic",
        costMoney: 500,
        highlight: true,
        onSelect: () => {
          usePlayerStore.getState().modifyMoney(-500);
          handleApplyViral(7);
        }
      },
      {
        label: "Let it ride (Risky)",
        onSelect: () => {
          // 50% chance of server crash (health drop)
          if (Math.random() > 0.5) {
            useProjectStore.setState(state => ({
              activeProjects: state.activeProjects.map(p => p.id === event.projectId ? { ...p, health: Math.max(0, p.health - 25) } : p)
            }));
          }
          handleApplyViral(2);
        }
      }
    ];
  } else if (event.type === 'investor_offer') {
    dialogText = `We just received an unexpected email! An angel investor saw "${event.projectName}" and wants to inject $${event.potentialAmount?.toLocaleString()} into our project!\n\nThis would give us a massive runway. Should we take their money?`;
    choices = [
      {
        label: `Accept Funding (+$${event.potentialAmount?.toLocaleString()})`,
        highlight: true,
        onSelect: () => {
          handleAcceptInvestor();
        }
      },
      {
        label: "Decline Offer (Retain Full Control)",
        onSelect: () => {
          useProjectStore.setState(state => ({
            activeProjects: state.activeProjects.map(p => p.id === event.projectId ? { ...p, reputation: p.reputation + 25 } : p)
          }));
          dismissCurrent();
        }
      }
    ];
  } else if (event.type === 'incident' && event.incident) {
    dialogText = `Emergency on "${event.projectName}"! \n\n${event.incident.title}: ${event.incident.description}\n\nWe need to handle this immediately before it damages our reputation and health. What's the plan?`;
    choices = [
      {
        label: `Handle Personally`,
        costEnergy: event.incident.energyCost,
        onSelect: () => {
          usePlayerStore.getState().modifyEnergy(-event.incident!.energyCost);
          handleResolveIncident();
        }
      },
      {
        label: `Pay Contractors to Fix It`,
        costMoney: event.incident.energyCost * 15, // e.g. 20 energy = $300
        onSelect: () => {
          usePlayerStore.getState().modifyMoney(-event.incident!.energyCost * 15);
          handleResolveIncident();
        }
      },
      {
        label: "Ignore It (Takes Damage)",
        danger: true,
        onSelect: () => {
          dismissCurrent();
        }
      }
    ];
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] pointer-events-auto overflow-hidden bg-black flex items-center justify-center">
      {/* Background */}
      <img src="/images/Background/pitch room.png" alt="Office" className="absolute inset-0 w-full h-full object-cover blur-md opacity-60 scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/80 pointer-events-none" />

      {/* Header Info */}
      <div className="absolute top-6 left-0 right-0 flex justify-center pointer-events-none z-20">
        <div className="bg-red-500/10 backdrop-blur-md border border-red-500/30 px-8 py-3 rounded-full shadow-xl pointer-events-auto text-center animate-pulse">
          <div className="text-red-400 font-black tracking-[0.3em] uppercase text-xs">Urgent Report</div>
          <div className="text-white font-bold text-sm mt-0.5">{event.projectName}</div>
        </div>
      </div>

      {/* Sprites */}
      <img
        src={workerSrc}
        alt={workerName}
        className="absolute object-contain object-bottom z-0"
        style={{
          bottom: "-65%",
          left:   "80%",
          height: "150%",
          opacity: 1,
          transform: "translateX(-50%)",
          transition: "opacity 0.35s, transform 0.35s",
          pointerEvents: "none",
          filter: STICKER_FILTER,
        }}
        draggable={false}
      />

      <img
        src={playerSrc}
        alt={identity?.name}
        className="absolute object-contain object-bottom z-0"
        style={{
          bottom: "-65%",
          left:   "20%",
          height: "150%",
          opacity: 0.5,
          transform: `translateX(-50%) scaleX(-1)`,
          transition: "opacity 0.35s, transform 0.35s",
          pointerEvents: "none",
          filter: STICKER_FILTER,
        }}
        draggable={false}
      />

      {/* Dialog & Choices Container */}
      <div
        className="absolute pointer-events-auto z-10 flex flex-col items-center w-full px-6"
        style={{ bottom: "40px" }}
      >
        {/* Dialogue Bubble */}
        <div
          className="relative rounded-[30px] px-8 py-6 shadow-[0_12px_48px_rgba(0,0,0,0.5)] border-4 border-[#e5dec9] w-full max-w-[1000px] mb-4"
          style={{ background: "#f0ead8" }}
        >
          <div className="mb-2">
            <span className="bg-[#18180f] text-[#f0ead8] text-[11px] font-black px-3 py-1 rounded-full tracking-widest uppercase shadow">
              {workerName}
            </span>
          </div>
          <p className="text-[#18180f] text-[18px] leading-relaxed font-bold whitespace-pre-line">
            {dialogText}
          </p>
        </div>

        {/* Choices */}
        <div className="w-full max-w-[1000px] grid grid-cols-1 md:grid-cols-2 gap-3">
          {choices.map((choice, i) => {
            const canAffordMoney = choice.costMoney === undefined || stats.money >= choice.costMoney;
            const canAffordEnergy = choice.costEnergy === undefined || stats.energy >= choice.costEnergy;
            const canAfford = canAffordMoney && canAffordEnergy;

            return (
              <button
                key={i}
                disabled={!canAfford}
                onClick={choice.onSelect}
                className={`group w-full text-left rounded-[20px] px-6 py-4 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all border-2
                  ${!canAfford ? 'opacity-40 cursor-not-allowed border-transparent grayscale' : 
                    choice.danger ? 'hover:border-red-500 hover:-translate-y-0.5' :
                    choice.highlight ? 'hover:border-emerald-500 hover:-translate-y-0.5' :
                    'hover:border-blue-400 hover:-translate-y-0.5'
                  }
                `}
                style={{ background: "#18180f" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-bold text-[15px] leading-snug ${choice.danger ? 'text-red-400' : choice.highlight ? 'text-emerald-400' : 'text-white'}`}>
                    {choice.label}
                  </span>
                </div>
                {(choice.costMoney || choice.costEnergy) && (
                  <div className="mt-2 flex gap-2">
                    {choice.costMoney && (
                      <span className={`text-[11px] font-black px-2 py-0.5 rounded-sm ${canAffordMoney ? 'bg-red-500/20 text-red-400' : 'bg-red-500/50 text-white'}`}>
                        -$ {choice.costMoney}
                      </span>
                    )}
                    {choice.costEnergy && (
                      <span className={`text-[11px] font-black px-2 py-0.5 rounded-sm ${canAffordEnergy ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-500/50 text-white'}`}>
                        -{choice.costEnergy} Energy
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}
