"use client";

import { useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

const ROUNDS      = 5;
const TAP_SECONDS = 5;
const READY_SECS  = 3;

const LOCATION_BONUS: Record<string, number> = {
  loc_gym: 1.25, loc_game_center: 1.1,
};

type Phase = "ready" | "tapping" | "rest" | "ended";

export default function TapChallenge() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyEnergy, stats, updateStats } = usePlayerStore();
  const { currentLocationId } = useLocationStore();

  const [phase,      setPhase]      = useState<Phase>("ready");
  const [round,      setRound]      = useState(1);
  const [timeLeft,   setTimeLeft]   = useState(TAP_SECONDS);
  const [countdown,  setCountdown]  = useState(READY_SECS);
  const [curTaps,    setCurTaps]    = useState(0);
  const [scores,     setScores]     = useState<number[]>([]);
  const [xp,         setXp]         = useState(0);

  const advTimer = useRef<NodeJS.Timeout | null>(null);
  const locationBonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  /* ── Energy cost on open ── */
  useEffect(() => {
    if (activeMiniGame === 'tap_challenge') modifyEnergy(-5);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  /* ── Reset on open ── */
  useEffect(() => {
    if (activeMiniGame === "tap_challenge") {
      setPhase("ready");
      setRound(1);
      setCountdown(READY_SECS);
      setCurTaps(0);
      setScores([]);
    }
  }, [activeMiniGame]);

  /* ── Pre-round countdown ── */
  useEffect(() => {
    if (phase !== "ready") return;
    if (countdown <= 0) {
      setPhase("tapping");
      setTimeLeft(TAP_SECONDS);
      setCurTaps(0);
      return;
    }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, phase]);

  /* ── Tap timer ── */
  useEffect(() => {
    if (phase !== "tapping") return;
    if (timeLeft <= 0) { finishRound(); return; }
    const t = setTimeout(() => setTimeLeft(tl => tl - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  const finishRound = () => {
    const saved = [...scores, curTaps];
    setScores(saved);
    setPhase("rest");
    advTimer.current = setTimeout(() => {
      if (round >= ROUNDS) {
        doEndGame(saved);
      } else {
        setRound(r => r + 1);
        setCurTaps(0);
        setTimeLeft(TAP_SECONDS);
        setPhase("tapping");
      }
    }, 1600);
  };

  const doEndGame = (finalScores: number[]) => {
    const total   = finalScores.reduce((a, b) => a + b, 0);
    const earned  = Math.round((12 + total * 0.6) * locationBonus);
    setXp(earned);
    gainSkillXp("sk_health",     Math.round(earned * 0.6));
    gainSkillXp("sk_discipline", Math.round(earned * 0.4));
    updateStats({
      happiness: Math.min(100, stats.happiness + 5),
      stress: Math.max(0, stats.stress - 8),
    });
    setPhase("ended");
  };

  useEffect(() => () => { if (advTimer.current) clearTimeout(advTimer.current); }, []);

  if (activeMiniGame !== "tap_challenge") return null;

  const total      = scores.reduce((a, b) => a + b, 0) + (phase === "tapping" ? curTaps : 0);
  const lastScore  = scores[scores.length - 1] ?? 0;
  const best       = scores.length ? Math.max(...scores) : 0;
  const timerPct   = (timeLeft / TAP_SECONDS) * 100;

  /* ── END SCREEN ── */
  if (phase === "ended") {
    const finalTotal = scores.reduce((a, b) => a + b, 0);
    const avg        = Math.round(finalTotal / ROUNDS);
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/85 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">💪</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Cardio Sprint — Complete</div>
            <div className="text-3xl font-black text-white mb-1">{finalTotal} total taps</div>
            <div className="text-zinc-500 text-sm mb-1">Best: {best} · Avg: {avg} · Per round: {scores.join(" · ")}</div>
            <div className="text-zinc-600 text-xs mb-6">{avg >= 30 ? "Beast mode 🔥" : avg >= 20 ? "Solid effort 💪" : "Keep training 🏋️"}</div>
            <div className="bg-orange-500/10 border border-orange-500/20 rounded-2xl px-6 py-4 mb-6 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">sk_health</div>
                <div className="text-2xl font-black text-orange-300">+{Math.round(xp * 0.6)}</div>
              </div>
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">sk_discipline</div>
                <div className="text-2xl font-black text-orange-300">+{Math.round(xp * 0.4)}</div>
              </div>
            </div>
            <div className="flex gap-3 justify-center mb-3">
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-3 py-2 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase">Mood</div>
                <div className="text-base font-black text-yellow-400">+5 😊</div>
              </div>
              <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-3 py-2 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase">Stress</div>
                <div className="text-base font-black text-purple-400">-8 😌</div>
              </div>
            </div>
            {locationBonus > 1 && (
              <div className="text-[10px] text-amber-400/70 mb-3">+{((locationBonus - 1) * 100).toFixed(0)}% gym bonus applied</div>
            )}
            <button onClick={closeMiniGame}
              className="bg-white text-black font-black text-sm px-8 py-3 rounded-xl hover:bg-zinc-100 transition-all">
              Continue →
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── PLAYING ── */
  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/85 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">💪 Cardio Sprint</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">
              Round {round} / {ROUNDS}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">{total} taps</span>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Timer bar */}
        <div className="h-1.5 bg-white/[0.04] shrink-0">
          {phase === "tapping" && (
            <div className="h-full bg-orange-400 transition-all duration-1000"
              style={{ width: `${timerPct}%` }} />
          )}
        </div>

        {/* ── Game content ── */}
        <div className="flex-1 flex flex-col items-center justify-center gap-5">

          {/* READY — countdown */}
          {phase === "ready" && (
            <div className="text-center">
              <div className="text-zinc-500 text-sm font-bold mb-6 uppercase tracking-widest">
                Round {round} — Get Ready!
              </div>
              <div className="text-9xl font-black text-white leading-none" style={{ animation: "pulse 1s ease-in-out infinite" }}>
                {countdown === 0 ? "GO!" : countdown}
              </div>
              <div className="text-zinc-600 text-xs mt-6">Tap the button as fast as you can</div>
            </div>
          )}

          {/* TAPPING */}
          {phase === "tapping" && (
            <div className="flex flex-col items-center gap-5">
              <div className={`text-5xl font-black tabular-nums leading-none ${timeLeft <= 2 ? "text-red-400 animate-pulse" : "text-white"}`}>
                {timeLeft}s
              </div>
              <button
                onClick={() => setCurTaps(t => t + 1)}
                className="w-48 h-48 rounded-full bg-orange-500/15 hover:bg-orange-500/30 active:bg-orange-500/50 border-4 border-orange-500/35 hover:border-orange-400/60 active:scale-95 transition-all duration-75 flex flex-col items-center justify-center select-none"
                style={{ WebkitUserSelect: "none", touchAction: "manipulation" }}
              >
                <span className="text-6xl leading-none">👊</span>
                <span className="text-orange-300 font-black text-base mt-2 tracking-widest uppercase">Tap!</span>
              </button>
              <div className="text-6xl font-black text-white tabular-nums">{curTaps}</div>
              <div className="text-zinc-600 text-xs tracking-widest uppercase">taps this round</div>
            </div>
          )}

          {/* REST between rounds */}
          {phase === "rest" && (
            <div className="text-center">
              <div className="text-6xl mb-4">⚡</div>
              <div className="text-white font-black text-xl mb-1">Round {round} done!</div>
              <div className="text-5xl font-black text-orange-400 mt-1">{lastScore}</div>
              <div className="text-zinc-500 text-sm">taps</div>
              {best > 0 && <div className="text-zinc-600 text-xs mt-3">Best: {best}</div>}
              {round < ROUNDS && (
                <div className="text-zinc-600 text-xs mt-4 animate-pulse">Next round starting…</div>
              )}
            </div>
          )}
        </div>

        {/* Round progress dots */}
        <div className="flex justify-center gap-2.5 pb-5 shrink-0">
          {Array.from({ length: ROUNDS }, (_, i) => (
            <div key={i} className={`rounded-full transition-all ${
              i < scores.length
                ? "w-2 h-2 bg-orange-400"
                : i === round - 1 && phase !== "rest"
                ? "w-3 h-3 bg-white scale-110"
                : "w-2 h-2 bg-white/[0.1]"
            }`} />
          ))}
        </div>
      </div>
    </div>
  );
}
