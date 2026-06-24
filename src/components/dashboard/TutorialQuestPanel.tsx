"use client";

import { usePlayerStore } from "@/store/playerStore";
import { useProjectStore } from "@/store/projectStore";
import { Gift, ChevronDown, ChevronUp, CheckCircle2, Lock } from "lucide-react";
import { useState } from "react";

interface TutorialQuest {
  id: string;
  icon: string;
  title: string;
  description: string;
  moneyReward: number;
  xpRewards: Record<string, number>;
  check: (ctx: QuestContext) => boolean;
}

interface QuestContext {
  day: number;
  activeProjects: ReturnType<typeof useProjectStore.getState>["activeProjects"];
  activeJobs: ReturnType<typeof usePlayerStore.getState>["activeJobs"];
}

const TUTORIAL_QUESTS: TutorialQuest[] = [
  {
    id: "tq_first_day",
    icon: "☀️",
    title: "Survived Day 1",
    description: "Selesaikan hari pertamamu.",
    moneyReward: 200,
    xpRewards: { sk_stress_management: 30 },
    check: ({ day }) => day >= 2,
  },
  {
    id: "tq_first_job",
    icon: "💼",
    title: "Hustle Mode",
    description: "Lamar pekerjaan pertama untuk menutupi biaya hidup.",
    moneyReward: 150,
    xpRewards: { sk_communication: 40 },
    check: ({ activeJobs }) => activeJobs.length > 0,
  },
  {
    id: "tq_start_project",
    icon: "📦",
    title: "Builder Mindset",
    description: "Mulai proyek pertamamu.",
    moneyReward: 300,
    xpRewards: { sk_entrepreneurship: 50 },
    check: ({ activeProjects }) => activeProjects.length > 0,
  },
  {
    id: "tq_launch_project",
    icon: "🚀",
    title: "Launch Day",
    description: "Launch proyek pertamamu ke dunia.",
    moneyReward: 500,
    xpRewards: { sk_entrepreneurship: 100, sk_marketing: 30 },
    check: ({ activeProjects }) => activeProjects.some(p => p.launchedAt !== undefined),
  },
  {
    id: "tq_first_users",
    icon: "👥",
    title: "Word of Mouth",
    description: "Raih 50 users pertama di salah satu proyekmu.",
    moneyReward: 400,
    xpRewards: { sk_marketing: 50, sk_social_media: 40 },
    check: ({ activeProjects }) => activeProjects.some(p => p.users >= 50),
  },
];

export default function TutorialQuestPanel() {
  const day                   = usePlayerStore(s => s.day);
  const hasSeenOnboarding     = usePlayerStore(s => s.hasSeenOnboarding);
  const activeJobs            = usePlayerStore(s => s.activeJobs);
  const tutorialQuestsClaimed = usePlayerStore(s => s.tutorialQuestsClaimed);
  const claimTutorialQuest    = usePlayerStore(s => s.claimTutorialQuest);
  const activeProjects        = useProjectStore(s => s.activeProjects);
  const [collapsed, setCollapsed] = useState(false);

  // Only show during first playthrough (Day 1-14) after onboarding modal dismissed
  if (!hasSeenOnboarding || day > 14) return null;

  const ctx: QuestContext = { day, activeProjects, activeJobs };

  const quests = TUTORIAL_QUESTS.map(q => ({
    ...q,
    completed: q.check(ctx),
    claimed: tutorialQuestsClaimed.includes(q.id),
  }));

  const allClaimed = quests.every(q => q.claimed);
  if (allClaimed) return null;

  const claimableCount = quests.filter(q => q.completed && !q.claimed).length;

  return (
    <div className="fixed bottom-6 right-6 z-[85] w-72 pointer-events-auto">
      <div className="rounded-2xl bg-zinc-950/95 border border-white/10 shadow-2xl overflow-hidden backdrop-blur-md">

        {/* Header */}
        <button
          onClick={() => setCollapsed(c => !c)}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition"
        >
          <div className="flex items-center gap-2">
            <Gift size={14} className="text-amber-400" />
            <span className="text-[11px] font-black text-white uppercase tracking-[0.2em]">
              Tutorial Quests
            </span>
            {claimableCount > 0 && (
              <span className="bg-amber-500 text-black text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none">
                {claimableCount}
              </span>
            )}
          </div>
          {collapsed ? <ChevronUp size={14} className="text-zinc-500" /> : <ChevronDown size={14} className="text-zinc-500" />}
        </button>

        {/* Quest list */}
        {!collapsed && (
          <div className="border-t border-white/5 divide-y divide-white/[0.04]">
            {quests.map(q => (
              <div key={q.id} className={`px-4 py-3 flex items-start gap-3 ${q.claimed ? "opacity-40" : ""}`}>
                {/* Status icon */}
                <div className="mt-0.5 shrink-0">
                  {q.claimed
                    ? <CheckCircle2 size={14} className="text-emerald-500" />
                    : q.completed
                      ? <div className="w-3.5 h-3.5 rounded-full bg-amber-500 animate-pulse mt-0.5" />
                      : <Lock size={13} className="text-zinc-700 mt-0.5" />
                  }
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-sm">{q.icon}</span>
                    <span className={`text-[11px] font-bold truncate ${q.claimed ? "text-zinc-500" : "text-white"}`}>
                      {q.title}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-500 leading-snug mb-2">{q.description}</p>

                  {/* Reward tag + claim button */}
                  {!q.claimed && (
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-emerald-400 font-bold">
                        +${q.moneyReward.toLocaleString()}
                      </span>
                      {q.completed && (
                        <button
                          onClick={() => claimTutorialQuest(q.id, q.moneyReward, q.xpRewards)}
                          className="text-[10px] font-black bg-amber-500 hover:bg-amber-400 text-black px-2.5 py-1 rounded-lg transition"
                        >
                          Claim
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom progress bar */}
        <div className="h-0.5 bg-zinc-900">
          <div
            className="h-full bg-amber-500 transition-all duration-700"
            style={{ width: `${(quests.filter(q => q.claimed).length / quests.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
