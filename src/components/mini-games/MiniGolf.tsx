"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

// Simple top-down mini golf: 5 holes
// Click+drag from ball to aim; drag distance=power. Release to shoot.
// Ball bounces off walls with friction until it stops or sinks.

interface Vec2 { x: number; y: number }

interface HoleDef {
  ballStart: Vec2;   // % of arena
  holePt: Vec2;      // % of arena
  par: number;
}

const HOLES: HoleDef[] = [
  { ballStart: { x: 15, y: 80 }, holePt: { x: 80, y: 20 }, par: 2 },
  { ballStart: { x: 10, y: 50 }, holePt: { x: 88, y: 50 }, par: 2 },
  { ballStart: { x: 50, y: 88 }, holePt: { x: 50, y: 12 }, par: 3 },
  { ballStart: { x: 12, y: 88 }, holePt: { x: 88, y: 12 }, par: 3 },
  { ballStart: { x: 50, y: 50 }, holePt: { x: 12, y: 12 }, par: 2 },
];

const FRICTION = 0.96;
const SINK_DIST = 4;     // % radius to sink
const MAX_SPEED = 18;
const MAX_STROKES = 7;
const POWER_SCALE = 0.35;

const LOCATION_BONUS: Record<string, number> = {
  loc_park: 1.25, loc_cafe: 1.1, loc_game_center: 1.1,
  loc_home: 1.0, loc_bed: 1.0, loc_workspace: 1.0, loc_coworking: 1.0,
  loc_web3_hub: 1.0, loc_crypto_exchange: 1.0, loc_gym: 1.05, loc_market: 1.0, loc_food_street: 1.0,
};

type HolePhase = "aiming" | "rolling" | "sunk";

export default function MiniGolf() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyEnergy, stats, updateStats } = usePlayerStore();
  const { currentLocationId } = useLocationStore();
  const bonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  const [holeIdx,   setHoleIdx]   = useState(0);
  const [holePhase, setHolePhase] = useState<HolePhase>("aiming");
  const [ball,      setBall]      = useState<Vec2>({ x: 15, y: 80 });
  const [strokes,   setStrokes]   = useState(0);
  const [strokesPerHole, setSPH]  = useState<number[]>([]);
  const [phase,     setPhase]     = useState<"playing" | "ended">("playing");
  const [aimFrom,   setAimFrom]   = useState<Vec2 | null>(null);
  const [aimTo,     setAimTo]     = useState<Vec2 | null>(null);
  const [xpEarned,  setXpEarned]  = useState(0);
  const [sunkMsg,   setSunkMsg]   = useState<string | null>(null);

  const velRef   = useRef<Vec2>({ x: 0, y: 0 });
  const ballRef  = useRef<Vec2>({ x: 15, y: 80 });
  const rafRef   = useRef<number | null>(null);
  const holeRef  = useRef<Vec2>({ x: 80, y: 20 });
  const phaseRef = useRef<HolePhase>("aiming");
  const strokesRef = useRef(0);
  const arenaRef = useRef<HTMLDivElement | null>(null);

  const stopRaf = () => { if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; } };

  const initHole = useCallback((idx: number) => {
    stopRaf();
    const h = HOLES[idx];
    ballRef.current = { ...h.ballStart };
    holeRef.current = { ...h.holePt };
    velRef.current  = { x: 0, y: 0 };
    strokesRef.current = 0;
    phaseRef.current = "aiming";
    setBall({ ...h.ballStart });
    setStrokes(0);
    setHolePhase("aiming");
    setAimFrom(null); setAimTo(null);
    setSunkMsg(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeMiniGame === "mini_golf") { initHole(0); setHoleIdx(0); setSPH([]); setPhase("playing"); }
    return () => stopRaf(); // always stop RAF when activeMiniGame changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  const startRoll = useCallback((vx: number, vy: number, sph: number[]) => {
    velRef.current = { x: vx, y: vy };
    phaseRef.current = "rolling";
    setHolePhase("rolling");
    strokesRef.current += 1;
    setStrokes(strokesRef.current);

    const tick = () => {
      velRef.current.x *= FRICTION;
      velRef.current.y *= FRICTION;
      ballRef.current.x += velRef.current.x;
      ballRef.current.y += velRef.current.y;

      // Wall bounce
      if (ballRef.current.x < 3)  { ballRef.current.x = 3;  velRef.current.x =  Math.abs(velRef.current.x); }
      if (ballRef.current.x > 97) { ballRef.current.x = 97; velRef.current.x = -Math.abs(velRef.current.x); }
      if (ballRef.current.y < 3)  { ballRef.current.y = 3;  velRef.current.y =  Math.abs(velRef.current.y); }
      if (ballRef.current.y > 97) { ballRef.current.y = 97; velRef.current.y = -Math.abs(velRef.current.y); }

      setBall({ ...ballRef.current });

      const dist = Math.hypot(ballRef.current.x - holeRef.current.x, ballRef.current.y - holeRef.current.y);
      const speed = Math.hypot(velRef.current.x, velRef.current.y);

      if (dist < SINK_DIST && speed < 3) {
        // SUNK
        stopRaf();
        setBall({ ...holeRef.current });
        phaseRef.current = "sunk";
        setHolePhase("sunk");
        const s = strokesRef.current;
        const par = HOLES[holeIdx].par;
        const msg = s === 1 ? "⛳ HOLE-IN-ONE!" : s <= par - 1 ? "🐦 Birdie!" : s === par ? "✅ Par" : s === par + 1 ? "🟡 Bogey" : "❌ Double+";
        setSunkMsg(msg);
        const newSPH = [...sph, s];
        setSPH(newSPH);

        if (holeIdx + 1 >= HOLES.length) {
          setTimeout(() => endGame(newSPH), 1200);
        } else {
          setTimeout(() => {
            setHoleIdx(i => i + 1);
            initHole(holeIdx + 1);
          }, 1500);
        }
        return;
      }

      if (speed < 0.15 && strokesRef.current < MAX_STROKES) {
        // Stopped, allow next shot
        stopRaf();
        phaseRef.current = "aiming";
        setHolePhase("aiming");
        return;
      }

      if (speed < 0.15 && strokesRef.current >= MAX_STROKES) {
        // Too many strokes — end hole
        stopRaf();
        phaseRef.current = "sunk";
        setHolePhase("sunk");
        const newSPH = [...sph, MAX_STROKES];
        setSPH(newSPH);
        setSunkMsg("❌ Max strokes");
        if (holeIdx + 1 >= HOLES.length) {
          setTimeout(() => endGame(newSPH), 1200);
        } else {
          setTimeout(() => { setHoleIdx(i => i + 1); initHole(holeIdx + 1); }, 1500);
        }
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holeIdx, initHole]);

  const endGame = useCallback((sph: number[]) => {
    setPhase("ended");
    const totalStrokes = sph.reduce((a, b) => a + b, 0);
    const totalPar = HOLES.reduce((a, h) => a + h.par, 0);
    const under = Math.max(0, totalPar - totalStrokes);
    const xp = Math.round((100 + under * 30 + Math.max(0, totalPar - totalStrokes + 3) * 15) * bonus);
    gainSkillXp("sk_health",   Math.round(xp * 0.5));
    gainSkillXp("sk_learning", Math.round(xp * 0.5));
    setXpEarned(xp);
    updateStats({
      happiness: Math.min(100, stats.happiness + 8),
      stress: Math.max(0, stats.stress - 5),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bonus, stats]);

  useEffect(() => {
    if (activeMiniGame === 'mini_golf') modifyEnergy(-10);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  const getArenaPos = (clientX: number, clientY: number): Vec2 | null => {
    const el = arenaRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width)  * 100,
      y: ((clientY - r.top)  / r.height) * 100,
    };
  };

  const onMouseDown = (e: React.MouseEvent) => {
    if (phaseRef.current !== "aiming") return;
    const pos = getArenaPos(e.clientX, e.clientY);
    if (!pos) return;
    setAimFrom(pos);
    setAimTo(pos);
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!aimFrom || phaseRef.current !== "aiming") return;
    const pos = getArenaPos(e.clientX, e.clientY);
    if (pos) setAimTo(pos);
  };
  const onMouseUp = (e: React.MouseEvent) => {
    if (!aimFrom || phaseRef.current !== "aiming") return;
    const pos = getArenaPos(e.clientX, e.clientY);
    if (!pos) { setAimFrom(null); setAimTo(null); return; }
    const dx = aimFrom.x - pos.x;
    const dy = aimFrom.y - pos.y;
    const mag = Math.hypot(dx, dy);
    if (mag < 1) { setAimFrom(null); setAimTo(null); return; }
    const speed = Math.min(mag * POWER_SCALE, MAX_SPEED);
    const nx = (dx / mag) * speed;
    const ny = (dy / mag) * speed;
    setAimFrom(null); setAimTo(null);
    startRoll(nx, ny, strokesPerHole);
  };

  if (activeMiniGame !== "mini_golf") return null;

  if (phase === "ended") {
    const total = strokesPerHole.reduce((a, b) => a + b, 0);
    const par   = HOLES.reduce((a, h) => a + h.par, 0);
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/85 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">{total <= par ? "🏆" : total <= par + 3 ? "⛳" : "😅"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Mini Golf — Complete</div>
            <div className="text-3xl font-black text-white mb-1">{total} strokes</div>
            <div className={`text-sm mb-6 font-bold ${total < par ? "text-emerald-400" : total === par ? "text-zinc-400" : "text-amber-400"}`}>
              Par {par} · {total < par ? `-${par - total} under` : total > par ? `+${total - par} over` : "Even"}
            </div>
            <div className="flex gap-2 justify-center mb-6">
              {HOLES.map((h, i) => (
                <div key={i} className={`w-11 py-2 rounded-xl text-center border ${
                  strokesPerHole[i] <= h.par - 1 ? "bg-emerald-500/20 border-emerald-500/40"
                  : strokesPerHole[i] === h.par   ? "bg-white/[0.06] border-white/[0.10]"
                  : "bg-amber-500/10 border-amber-500/30"
                }`}>
                  <div className="text-[9px] text-zinc-500">H{i+1}</div>
                  <div className={`text-sm font-black ${
                    strokesPerHole[i] <= h.par - 1 ? "text-emerald-400"
                    : strokesPerHole[i] === h.par ? "text-zinc-300"
                    : "text-amber-400"
                  }`}>{strokesPerHole[i] ?? "-"}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-3 justify-center mb-4">
              <div className="text-purple-300 text-sm font-black">+{xpEarned} XP</div>
              <div className="text-yellow-400 text-sm font-black">+8 😊 Mood</div>
              <div className="text-blue-400 text-sm font-black">-5 😌 Stress</div>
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

  const currentHole = HOLES[holeIdx];
  const aimLineVisible = aimFrom && aimTo && holePhase === "aiming";
  const aimDx = aimLineVisible ? aimFrom!.x - aimTo!.x : 0;
  const aimDy = aimLineVisible ? aimFrom!.y - aimTo!.y : 0;
  const aimMag = aimLineVisible ? Math.hypot(aimDx, aimDy) : 0;
  const power = Math.min(100, (aimMag / (MAX_SPEED / POWER_SCALE)) * 100);

  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/85 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">⛳ Mini Golf</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">
              Hole {holeIdx + 1}/{HOLES.length} · Par {currentHole?.par}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-zinc-400 text-xs">Stroke {strokes}/{MAX_STROKES}</span>
            <div className="flex gap-1">
              {HOLES.map((_, i) => (
                <div key={i} className={`w-2 h-2 rounded-full ${
                  i < holeIdx ? "bg-emerald-500" : i === holeIdx ? "bg-white" : "bg-zinc-700"
                }`} />
              ))}
            </div>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Arena */}
        <div className="flex-1 flex items-center justify-center px-4 py-3 gap-6">
          <div
            ref={arenaRef}
            className="relative bg-green-900/40 border-2 border-green-800/50 rounded-2xl cursor-crosshair overflow-hidden select-none"
            style={{ width: 380, height: 380 }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={() => { setAimFrom(null); setAimTo(null); }}
          >
            {/* Green texture lines */}
            <div className="absolute inset-0 opacity-10"
              style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 18px, rgba(255,255,255,0.5) 18px, rgba(255,255,255,0.5) 19px)" }} />

            {/* Hole (cup) */}
            <div className="absolute w-5 h-5 rounded-full bg-black border-2 border-zinc-600 flex items-center justify-center"
              style={{ left: `${currentHole.holePt.x}%`, top: `${currentHole.holePt.y}%`, transform: "translate(-50%,-50%)" }}>
              <div className="w-1 h-3 bg-yellow-400" style={{ position: "absolute", bottom: "100%", left: "50%", transform: "translateX(-50%)" }} />
              <span className="text-yellow-400 text-[8px] absolute -top-5 -right-1">⛳</span>
            </div>

            {/* Aim line */}
            {aimLineVisible && aimFrom && aimTo && aimMag > 1 && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ overflow: "visible" }}>
                <line
                  x1={`${ball.x}%`} y1={`${ball.y}%`}
                  x2={`${ball.x + aimDx}%`} y2={`${ball.y + aimDy}%`}
                  stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeDasharray="4 3"
                />
              </svg>
            )}

            {/* Ball */}
            <div className={`absolute w-5 h-5 rounded-full bg-white border-2 border-zinc-300 shadow-[0_0_8px_rgba(255,255,255,0.6)] transition-none ${
              holePhase === "sunk" ? "scale-0" : ""
            }`}
              style={{ left: `${ball.x}%`, top: `${ball.y}%`, transform: `translate(-50%,-50%) ${holePhase === "sunk" ? "scale(0)" : ""}`, transition: holePhase === "sunk" ? "transform 0.4s" : "none" }} />

            {/* Sunk message */}
            {sunkMsg && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-black/60 backdrop-blur-sm rounded-2xl px-6 py-3 text-center">
                  <div className="text-white font-black text-xl">{sunkMsg}</div>
                  <div className="text-zinc-400 text-sm">{strokes} stroke{strokes !== 1 ? "s" : ""}</div>
                </div>
              </div>
            )}

            {/* Instructions */}
            {holePhase === "aiming" && !aimFrom && (
              <div className="absolute bottom-3 left-0 right-0 text-center text-[10px] text-green-400/60 font-bold pointer-events-none">
                Click + drag from ball area to aim & power
              </div>
            )}
          </div>

          {/* Side info */}
          <div className="flex flex-col gap-4 w-36 shrink-0">
            {/* Power meter */}
            <div>
              <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-1.5">Power</div>
              <div className="relative h-40 w-8 bg-zinc-800 rounded-full overflow-hidden mx-auto">
                <div className="absolute inset-x-0 bottom-0 rounded-full transition-none"
                  style={{
                    height: `${power}%`,
                    background: power > 80 ? "#ef4444" : power > 50 ? "#f59e0b" : "#22c55e"
                  }} />
              </div>
              <div className="text-center text-xs font-black text-zinc-400 mt-1">{Math.round(power)}%</div>
            </div>

            {/* Scorecard */}
            <div>
              <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-1.5">Scorecard</div>
              {HOLES.map((h, i) => (
                <div key={i} className="flex justify-between text-[10px] py-0.5">
                  <span className="text-zinc-600">H{i+1} (p{h.par})</span>
                  <span className={`font-black ${
                    strokesPerHole[i] == null ? "text-zinc-700"
                    : strokesPerHole[i] < h.par ? "text-emerald-400"
                    : strokesPerHole[i] === h.par ? "text-zinc-300"
                    : "text-amber-400"
                  }`}>{strokesPerHole[i] ?? (i === holeIdx ? strokes || "-" : "-")}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
