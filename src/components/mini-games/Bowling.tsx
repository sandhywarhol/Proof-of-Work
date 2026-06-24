"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

// 5-frame simplified bowling: each frame = 1 throw (10 pins)
// Strike on first throw → frame done, show 🎳
// Else 2nd throw on remaining pins → spare check
const TOTAL_FRAMES = 5;
const PIN_COUNT = 10;

// Pin layout positions (row, col for 4-3-2-1 formation)
const PIN_POSITIONS = [
  // row 0 (back): 4 pins
  [10, 18], [26, 18], [42, 18], [58, 18],
  // row 1: 3 pins
  [18, 32], [34, 32], [50, 32],
  // row 2: 2 pins
  [26, 46], [42, 46],
  // row 3 (front): 1 pin
  [34, 60],
];

type FramePhase = "aim" | "power" | "rolling" | "done";

interface FrameResult { throw1: number; throw2?: number; isStrike: boolean; isSpare: boolean }

const LOCATION_BONUS: Record<string, number> = {
  loc_game_center: 1.25, loc_cafe: 1.1, loc_food_street: 1.1,
  loc_home: 1.0, loc_bed: 1.0, loc_workspace: 1.0, loc_coworking: 1.0,
  loc_web3_hub: 1.0, loc_crypto_exchange: 1.0, loc_gym: 1.1, loc_market: 1.0, loc_park: 1.0,
};

function calcKnockedPins(aim: number, power: number, standing: number): number {
  // aim: 0-100 (50 = center perfect), power: 0-100 (65-80 = optimal)
  const aimDev  = Math.abs(aim - 50) / 50;  // 0=perfect, 1=worst
  const pwrDev  = Math.abs(power - 72) / 72; // 0=perfect, ~1=worst
  const accuracy = Math.max(0, 1 - aimDev * 1.2 - pwrDev * 0.5);
  const base = Math.round(accuracy * standing);
  const noise = Math.floor(Math.random() * 2) - (Math.random() > 0.5 ? 1 : 0);
  return Math.max(0, Math.min(standing, base + noise));
}

export default function Bowling() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyEnergy, stats, updateStats } = usePlayerStore();
  const { currentLocationId } = useLocationStore();
  const bonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  const [frameIdx,   setFrameIdx]   = useState(0);
  const [framePhase, setFramePhase] = useState<FramePhase>("aim");
  const [throwNum,   setThrowNum]   = useState(1); // 1 or 2
  const [standingPins, setStanding] = useState<boolean[]>(Array(PIN_COUNT).fill(true));
  const [frames,     setFrames]     = useState<FrameResult[]>([]);
  const [aim,        setAim]        = useState(50);
  const [power,      setPower]      = useState(0);
  const [phase,      setPhase]      = useState<"playing" | "ended">("playing");
  const [rollingResult, setRollingResult] = useState<number | null>(null);

  const aimDir    = useRef(1);
  const aimRef    = useRef(50);
  const powerDir  = useRef(1);
  const powerRef  = useRef(0);
  const aimTimer  = useRef<ReturnType<typeof setInterval> | null>(null);
  const powerTimer= useRef<ReturnType<typeof setInterval> | null>(null);

  const stopAllTimers = () => {
    if (aimTimer.current)   { clearInterval(aimTimer.current);   aimTimer.current   = null; }
    if (powerTimer.current) { clearInterval(powerTimer.current); powerTimer.current = null; }
  };

  // Reset game on open; stop timers on close
  useEffect(() => {
    if (activeMiniGame === "bowling") {
      stopAllTimers();
      setFrameIdx(0); setFramePhase("aim"); setThrowNum(1);
      setStanding(Array(PIN_COUNT).fill(true));
      setFrames([]); setPhase("playing"); setRollingResult(null);
      setAim(50); setPower(0);
    }
    return () => stopAllTimers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  // Aim oscillation
  useEffect(() => {
    if (framePhase !== "aim" || phase !== "playing") { stopAllTimers(); return; }
    aimRef.current = 50; setAim(50); aimDir.current = 1;
    aimTimer.current = setInterval(() => {
      aimRef.current += aimDir.current * 1.8;
      if (aimRef.current >= 95) aimDir.current = -1;
      if (aimRef.current <= 5)  aimDir.current =  1;
      setAim(Math.round(aimRef.current));
    }, 30);
    return () => stopAllTimers();
  }, [framePhase, phase, frameIdx, throwNum]);

  // Power oscillation
  useEffect(() => {
    if (framePhase !== "power" || phase !== "playing") return;
    powerRef.current = 0; setPower(0); powerDir.current = 1;
    powerTimer.current = setInterval(() => {
      powerRef.current += powerDir.current * 2.5;
      if (powerRef.current >= 100) powerDir.current = -1;
      if (powerRef.current <= 0)   powerDir.current =  1;
      setPower(Math.round(powerRef.current));
    }, 30);
    return () => stopAllTimers();
  }, [framePhase, phase]);

  const lockAim = () => {
    if (framePhase !== "aim") return;
    stopAllTimers();
    setFramePhase("power");
  };

  const lockPower = () => {
    if (framePhase !== "power") return;
    stopAllTimers();
    const lockedPower = powerRef.current;
    const lockedAim   = aimRef.current;
    const standing = standingPins.filter(Boolean).length;
    const knocked  = calcKnockedPins(lockedAim, lockedPower, standing);
    setRollingResult(knocked);
    setFramePhase("rolling");

    setTimeout(() => {
      const newStanding = [...standingPins];
      // knock down `knocked` random standing pins
      const standIdxs = newStanding.map((v, i) => v ? i : -1).filter(i => i >= 0);
      const toKnock = standIdxs.sort(() => Math.random() - 0.5).slice(0, knocked);
      toKnock.forEach(i => { newStanding[i] = false; });
      setStanding(newStanding);

      const isStrike = standing === PIN_COUNT && knocked === PIN_COUNT;
      const remainAfter = standing - knocked;
      const isSpare = !isStrike && throwNum === 2 && remainAfter === 0;

      if (isStrike || throwNum === 2) {
        // Frame done
        const result: FrameResult = {
          throw1: throwNum === 1 ? knocked : frames[frameIdx]?.throw1 ?? 0,
          throw2: throwNum === 2 ? knocked : undefined,
          isStrike,
          isSpare,
        };
        // Build final frames array from stale `frames` + current result
        const updatedFrames = [...frames];
        updatedFrames[frameIdx] = result;
        setFrames(updatedFrames);
        setFramePhase("done");

        if (frameIdx + 1 >= TOTAL_FRAMES) {
          setTimeout(() => endGame(updatedFrames), 800);
        } else {
          setTimeout(() => {
            setFrameIdx(i => i + 1);
            setThrowNum(1);
            setStanding(Array(PIN_COUNT).fill(true));
            setRollingResult(null);
            setFramePhase("aim");
          }, 900);
        }
      } else {
        // 2nd throw
        setThrowNum(2);
        setRollingResult(null);
        setFramePhase("aim");
        // Update frame throw1
        const t1Frames = [...frames];
        t1Frames[frameIdx] = { throw1: knocked, isStrike: false, isSpare: false };
        setFrames(t1Frames);
      }
    }, 1000);
  };

  const endGame = useCallback((finalFrames: FrameResult[]) => {
    const totalPins = finalFrames.reduce((s, f) => {
      return s + f.throw1 + (f.throw2 ?? 0);
    }, 0);
    const xp = Math.round((totalPins * 2 + finalFrames.filter(f => f.isStrike).length * 20 + finalFrames.filter(f => f.isSpare).length * 10) * bonus);
    gainSkillXp("sk_community_building", Math.round(xp * 0.6));
    gainSkillXp("sk_discipline",         Math.round(xp * 0.4));
    updateStats({
      happiness: Math.min(100, stats.happiness + 8),
      stress: Math.max(0, stats.stress - 5),
    });
    setPhase("ended");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bonus, stats]);

  useEffect(() => {
    if (activeMiniGame === 'bowling') modifyEnergy(-10);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  if (activeMiniGame !== "bowling") return null;

  const totalScore = frames.reduce((s, f) => s + f.throw1 + (f.throw2 ?? 0), 0);

  if (phase === "ended") {
    const strikes = frames.filter(f => f.isStrike).length;
    const spares  = frames.filter(f => f.isSpare).length;
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/85 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">{totalScore >= 40 ? "🏆" : totalScore >= 25 ? "🎳" : "😅"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Bowling — Complete</div>
            <div className="text-4xl font-black text-white mb-1">{totalScore}</div>
            <div className="text-zinc-500 text-sm mb-6">
              {strikes} 🎳 strikes · {spares} spare{spares !== 1 ? "s" : ""}
            </div>
            <div className="flex gap-2 justify-center mb-4">
              {frames.map((f, i) => (
                <div key={i} className={`w-12 py-2 rounded-xl text-center font-black text-sm border ${
                  f.isStrike ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                  : f.isSpare ? "bg-blue-500/20 border-blue-500/40 text-blue-300"
                  : "bg-white/[0.05] border-white/[0.10] text-zinc-400"
                }`}>
                  <div className="text-xs">{f.isStrike ? "X" : f.isSpare ? "/" : ""}</div>
                  <div>{f.throw1 + (f.throw2 ?? 0)}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-3 justify-center mb-4">
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-4 py-2 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest">Mood</div>
                <div className="text-lg font-black text-yellow-400">+8 😊</div>
              </div>
              <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-4 py-2 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest">Stress</div>
                <div className="text-lg font-black text-purple-400">-5 😌</div>
              </div>
            </div>
            <button onClick={closeMiniGame}
              className="bg-white text-black font-black px-8 py-3 rounded-xl hover:bg-zinc-100 transition-all text-sm">
              Continue →
            </button>
          </div>
        </div>
      </div>
    );
  }

  const standingCount = standingPins.filter(Boolean).length;

  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/85 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">🎳 Bowling</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">
              Frame {frameIdx + 1}/{TOTAL_FRAMES} · Throw {throwNum}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-white font-black text-sm">Score: {totalScore}</span>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        <div className="flex-1 flex items-center gap-8 px-8 py-4">

          {/* Lane view */}
          <div className="flex flex-col items-center flex-1 gap-4">

            {/* Pin layout */}
            <div className="relative bg-amber-900/20 border border-amber-800/30 rounded-2xl" style={{ width: 90, height: 90 }}>
              {PIN_POSITIONS.map(([x, y], i) => (
                <div key={i} className={`absolute w-4 h-4 rounded-full border transition-all ${
                  standingPins[i]
                    ? "bg-white border-zinc-300 shadow-[0_0_6px_rgba(255,255,255,0.4)]"
                    : "bg-zinc-700 border-zinc-600 opacity-40"
                }`} style={{ left: x, top: y, transform: "translate(-50%,-50%)" }} />
              ))}
              {/* Ball */}
              {framePhase === "rolling" && (
                <div className="absolute w-5 h-5 rounded-full bg-indigo-500 border border-indigo-300 shadow-lg"
                  style={{ left: "50%", top: "90%", transform: "translate(-50%,-50%)", animation: "none" }} />
              )}
            </div>

            <div className="text-zinc-500 text-[11px] font-bold">{standingCount} pins standing</div>

            {/* Rolling result */}
            {framePhase === "rolling" && rollingResult !== null && (
              <div className={`text-2xl font-black animate-pulse ${
                rollingResult === standingCount ? "text-amber-400" : rollingResult > 5 ? "text-emerald-400" : "text-zinc-400"
              }`}>
                {rollingResult === standingCount && throwNum === 1 ? "🎳 STRIKE!" :
                 rollingResult === standingCount && throwNum === 2 ? "/ SPARE!" :
                 `${rollingResult} pins!`}
              </div>
            )}

            {/* Frame scoreboard */}
            <div className="flex gap-1.5">
              {Array(TOTAL_FRAMES).fill(0).map((_, i) => {
                const f = frames[i];
                return (
                  <div key={i} className={`w-11 h-10 rounded-lg border flex flex-col items-center justify-center ${
                    i === frameIdx ? "border-white/30 bg-white/[0.06]"
                    : f ? "border-white/[0.08] bg-white/[0.03]"
                    : "border-white/[0.04] bg-transparent"
                  }`}>
                    {f && (
                      <>
                        <div className="text-[8px] text-zinc-600 font-bold">
                          {f.isStrike ? "X" : f.isSpare ? "/" : `${f.throw1}+${f.throw2 ?? "?"}`}
                        </div>
                        <div className="text-xs font-black text-zinc-300">{f.throw1 + (f.throw2 ?? 0)}</div>
                      </>
                    )}
                    {!f && i === frameIdx && <div className="text-[8px] text-zinc-600">→</div>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-center gap-6 w-52 shrink-0">

            {/* Aim indicator */}
            <div className="w-full">
              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1.5 text-center">
                {framePhase === "aim" ? "AIM — Click to lock!" : "Aim locked"}
              </div>
              <div className="relative h-4 bg-zinc-800 rounded-full overflow-hidden mb-2">
                {/* Sweet spot */}
                <div className="absolute inset-y-0 bg-emerald-500/20" style={{ left: "35%", width: "30%" }} />
                <div className={`absolute inset-y-0 w-2 rounded-full transition-none ${
                  framePhase === "aim" ? "bg-white" : "bg-emerald-400"
                }`} style={{ left: `${(framePhase !== "aim" ? aimRef.current : aim) - 1}%` }} />
              </div>
              <button
                onClick={lockAim}
                disabled={framePhase !== "aim"}
                className={`w-full py-3 rounded-xl font-black text-sm transition-all border ${
                  framePhase === "aim"
                    ? "bg-white text-black border-transparent hover:bg-zinc-200 active:scale-95"
                    : "bg-white/[0.04] border-white/[0.08] text-zinc-600 cursor-not-allowed"
                }`}>
                {framePhase === "aim" ? "🎯 Lock Aim" : `Aim: ${Math.round(aimRef.current)}`}
              </button>
            </div>

            {/* Power indicator */}
            <div className="w-full">
              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1.5 text-center">
                {framePhase === "power" ? "POWER — Click to throw!" : framePhase === "aim" ? "Power (next)" : ""}
              </div>
              <div className="relative h-full w-8 bg-zinc-800 rounded-full overflow-hidden mx-auto mb-2" style={{ height: 80 }}>
                <div className="absolute inset-x-0 bg-emerald-500/20" style={{ bottom: "55%", height: "20%" }} />
                <div className={`absolute inset-x-0 bottom-0 rounded-full transition-none ${
                  framePhase === "power" ? "bg-indigo-400" : "bg-zinc-600"
                }`} style={{ height: `${framePhase !== "power" ? 0 : power}%` }} />
              </div>
              <button
                onClick={lockPower}
                disabled={framePhase !== "power"}
                className={`w-full py-3 rounded-xl font-black text-sm transition-all border ${
                  framePhase === "power"
                    ? "bg-indigo-500 text-white border-transparent hover:bg-indigo-400 active:scale-95"
                    : "bg-white/[0.04] border-white/[0.08] text-zinc-600 cursor-not-allowed"
                }`}>
                {framePhase === "power" ? "🎳 THROW!" : "Power"}
              </button>
            </div>

            <div className="text-[10px] text-zinc-600 text-center leading-relaxed">
              Green zone = sweet spot<br />
              Strike = all {PIN_COUNT} pins
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
