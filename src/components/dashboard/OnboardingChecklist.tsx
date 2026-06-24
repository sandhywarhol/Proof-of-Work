"use client";

import { usePlayerStore } from "@/store/playerStore";
import { useProjectStore } from "@/store/projectStore";
import { CheckCircle2, Circle, X } from "lucide-react";
import { useState } from "react";

interface Task {
  label: string;
  done: boolean;
}

export default function OnboardingChecklist() {
  const day               = usePlayerStore(s => s.day);
  const hasSeenOnboarding = usePlayerStore(s => s.hasSeenOnboarding);
  const activeJobs        = usePlayerStore(s => s.activeJobs);
  const activeProjects    = useProjectStore(s => s.activeProjects);
  const [dismissed, setDismissed] = useState(false);

  // Show only on day 1, after the intro modal has been seen
  if (!hasSeenOnboarding || day > 1 || dismissed) return null;

  const hasProject = activeProjects.length > 0;
  const hasJob     = activeJobs.length > 0;

  const tasks: Task[] = [
    { label: "Start your first project   →  tap Projects",  done: hasProject },
    { label: "Apply for a job              →  tap Career",    done: hasJob },
    { label: "End the day when energy runs low",              done: false },
  ];

  const allDone = tasks.every(t => t.done);

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] w-full max-w-sm pointer-events-auto"
      style={{ animation: "slideUp 0.4s ease" }}
    >
      <div className="rounded-2xl bg-zinc-950/95 border border-white/10 shadow-2xl overflow-hidden backdrop-blur-md">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
          <span className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.25em]">
            Day 1 — Getting Started
          </span>
          <button onClick={() => setDismissed(true)} className="text-zinc-600 hover:text-zinc-400 transition">
            <X size={14} />
          </button>
        </div>

        {/* Tasks */}
        <div className="px-4 py-3 space-y-2.5">
          {tasks.map((task, i) => (
            <div key={i} className="flex items-center gap-3">
              {task.done
                ? <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                : <Circle      size={15} className="text-zinc-700 shrink-0" />
              }
              <span className={`text-xs leading-snug ${task.done ? "line-through text-zinc-600" : "text-zinc-300"}`}>
                {task.label}
              </span>
            </div>
          ))}
        </div>

        {/* Bottom bar — progress */}
        <div className="h-0.5 bg-zinc-900">
          <div
            className="h-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${(tasks.filter(t => t.done).length / tasks.length) * 100}%` }}
          />
        </div>

        {allDone && (
          <div className="px-4 py-2 text-center text-[11px] text-emerald-400 font-bold">
            Great start! End the day to continue your journey.
          </div>
        )}
      </div>

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translate(-50%, 16px); }
          to   { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>
    </div>
  );
}
