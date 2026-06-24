"use client";

import { usePlayerStore } from "@/store/playerStore";
import { useState, useEffect } from "react";
import { ArrowRight, Rocket, Zap, DollarSign, TrendingUp, ChevronRight } from "lucide-react";

const SLIDES = [
  {
    eyebrow: "Day 1",
    headline: "Your story begins now.",
    body: "You have $5,000, an idea, and the next few years of your life. Make them count.",
    icon: null,
    accent: "from-indigo-500/20",
  },
  {
    eyebrow: "The Loop",
    headline: "Build → Launch → Grow",
    body: "Start a project, work on it daily, launch it to the world, then grow it until investors come knocking.",
    icon: <Rocket size={32} className="text-orange-400" />,
    accent: "from-orange-500/20",
  },
  {
    eyebrow: "Energy",
    headline: "Every action costs energy.",
    body: "You start each day with 100 energy. Spend it on projects, mini-games, or activities. It fully recovers overnight.",
    icon: <Zap size={32} className="text-yellow-400" />,
    accent: "from-yellow-500/20",
  },
  {
    eyebrow: "Money",
    headline: "Living costs money every day.",
    body: "Housing, food, and expenses drain ~$33/day even when you do nothing. Get a project earning revenue before your $5k runs dry.",
    icon: <DollarSign size={32} className="text-emerald-400" />,
    accent: "from-emerald-500/20",
  },
  {
    eyebrow: "The Goal",
    headline: "Build a company worth millions.",
    body: "Bootstrap → Seed → Series A → Series B → IPO. Each stage unlocks more team, more projects, higher valuation.",
    icon: <TrendingUp size={32} className="text-blue-400" />,
    accent: "from-blue-500/20",
  },
];

export default function OnboardingModal() {
  const { day, hasSeenOnboarding, markOnboardingSeen, identity } = usePlayerStore();
  const [step, setStep] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (day === 1 && !hasSeenOnboarding) setIsOpen(true);
  }, [day, hasSeenOnboarding]);

  if (!isOpen) return null;

  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;
  const name = identity.name || "Founder";

  const handleNext = () => {
    if (!isLast) {
      setStep(s => s + 1);
    } else {
      markOnboardingSeen();
      setIsOpen(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/95 backdrop-blur-sm p-6">

      {/* Progress dots */}
      <div className="flex gap-2 mb-12">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => setStep(i)}
            className={`h-1 rounded-full transition-all duration-300 ${
              i === step ? "w-8 bg-white" : "w-2 bg-white/20"
            }`}
          />
        ))}
      </div>

      {/* Card */}
      <div
        key={step}
        className={`w-full max-w-lg rounded-3xl border border-white/10 overflow-hidden bg-gradient-to-b ${slide.accent} to-zinc-950 p-8 shadow-2xl`}
        style={{ animation: "fadeSlideIn 0.3s ease" }}
      >
        {/* Icon */}
        {slide.icon && (
          <div className="mb-6 w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center">
            {slide.icon}
          </div>
        )}

        {/* Text */}
        <p className="text-[11px] text-zinc-500 font-black uppercase tracking-[0.25em] mb-3">
          {slide.eyebrow}
        </p>
        <h2 className="text-3xl font-black text-white leading-tight mb-4">
          {step === 0 ? `${name}, ${slide.headline}` : slide.headline}
        </h2>
        <p className="text-zinc-400 text-base leading-relaxed">
          {slide.body}
        </p>

        {/* Day 1 task summary (last slide only) */}
        {isLast && (
          <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2">
            <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-3">
              Your Day 1 Tasks
            </p>
            {[
              { icon: "📦", text: "Start your first project (tap Projects)" },
              { icon: "💼", text: "Apply for a job to cover living costs (tap Career)" },
              { icon: "⏭", text: "End the day when your energy is spent" },
            ].map((t, i) => (
              <div key={i} className="flex items-center gap-3 text-sm text-zinc-300">
                <span className="text-base">{t.icon}</span>
                <span>{t.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="mt-8 flex items-center gap-4">
        {step > 0 && (
          <button
            onClick={() => setStep(s => s - 1)}
            className="text-zinc-600 hover:text-zinc-400 text-sm font-bold transition"
          >
            Back
          </button>
        )}
        <button
          onClick={handleNext}
          className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-white text-black font-black text-sm tracking-wide hover:bg-zinc-100 transition-all shadow-lg"
        >
          {isLast ? "Start Playing" : "Next"}
          {isLast ? <Rocket size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      <p className="mt-6 text-zinc-700 text-xs">
        {step + 1} / {SLIDES.length}
      </p>

      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
