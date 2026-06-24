"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

const COLS = 4, ROWS = 4;
type Grid = number[][];
type Dir = "left" | "right" | "up" | "down";

const TILE_COLORS: Record<number, string> = {
  2:    "bg-zinc-700 text-zinc-100",
  4:    "bg-zinc-600 text-zinc-100",
  8:    "bg-orange-800 text-orange-100",
  16:   "bg-orange-700 text-orange-100",
  32:   "bg-orange-600 text-white",
  64:   "bg-orange-500 text-white",
  128:  "bg-yellow-600 text-white",
  256:  "bg-yellow-500 text-white",
  512:  "bg-amber-400 text-zinc-900",
  1024: "bg-amber-300 text-zinc-900",
  2048: "bg-yellow-300 text-zinc-900",
};

function empty(): Grid {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function addTile(g: Grid): Grid {
  const cells: [number, number][] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (g[r][c] === 0) cells.push([r, c]);
  if (!cells.length) return g;
  const [r, c] = cells[Math.floor(Math.random() * cells.length)];
  const ng = g.map(row => [...row]);
  ng[r][c] = Math.random() < 0.85 ? 2 : 4;
  return ng;
}

function slideRow(row: number[]): { out: number[]; pts: number } {
  const f = row.filter(n => n !== 0);
  let pts = 0;
  for (let i = 0; i < f.length - 1; i++) {
    if (f[i] === f[i + 1]) { f[i] *= 2; pts += f[i]; f.splice(i + 1, 1); }
  }
  while (f.length < COLS) f.push(0);
  return { out: f, pts };
}

function applyMove(g: Grid, dir: Dir): { grid: Grid; pts: number; moved: boolean } {
  let ng = g.map(row => [...row]);
  let total = 0;

  const slide = (row: number[]) => { const r = slideRow(row); total += r.pts; return r.out; };

  if (dir === "left")  ng = ng.map(slide);
  if (dir === "right") ng = ng.map(r => slide([...r].reverse()).reverse());
  if (dir === "up") {
    for (let c = 0; c < COLS; c++) {
      const col = ng.map(r => r[c]);
      slide(col).forEach((v, r) => { ng[r][c] = v; });
    }
  }
  if (dir === "down") {
    for (let c = 0; c < COLS; c++) {
      const col = ng.map(r => r[c]).reverse();
      slide(col).reverse().forEach((v, r) => { ng[r][c] = v; });
    }
  }

  const moved = ng.some((row, r) => row.some((v, c) => v !== g[r][c]));
  return { grid: ng, pts: total, moved };
}

function gameOver(g: Grid): boolean {
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (g[r][c] === 0) return false;
      if (r + 1 < ROWS && g[r][c] === g[r + 1][c]) return false;
      if (c + 1 < COLS && g[r][c] === g[r][c + 1]) return false;
    }
  return true;
}

const LOCATION_BONUS: Record<string, number> = {
  loc_home: 1.2, loc_bed: 1.0, loc_workspace: 1.1, loc_coworking: 1.05,
  loc_cafe: 1.0, loc_food_street: 1.0, loc_web3_hub: 1.05, loc_crypto_exchange: 1.0,
  loc_gym: 1.0, loc_market: 1.0, loc_park: 1.0, loc_game_center: 1.1,
};

export default function Game2048() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyMoney, modifyEnergy } = usePlayerStore();
  const { currentLocationId } = useLocationStore();

  const [grid, setGrid] = useState<Grid>(empty);
  const [score, setScore] = useState(0);
  const [best,  setBest]  = useState(0);
  const [phase, setPhase] = useState<"idle" | "playing" | "won" | "over">("idle");
  const [wonAndContinue, setWonAndContinue] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(false);
  const [moneyAwarded, setMoneyAwarded] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const bonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  const startGame = () => {
    let g = empty();
    g = addTile(g);
    g = addTile(g);
    setGrid(g);
    setScore(0);
    setPhase("playing");
    setWonAndContinue(false);
    setXpAwarded(false);
  };

  const handleMove = useCallback((dir: Dir) => {
    if (phase !== "playing") return;
    setGrid(prev => {
      const { grid: ng, pts, moved } = applyMove(prev, dir);
      if (!moved) return prev;
      const ng2 = addTile(ng);
      setScore(s => {
        const ns = s + pts;
        setBest(b => Math.max(b, ns));
        return ns;
      });
      const max = ng2.flat().reduce((a, b) => Math.max(a, b), 0);
      if (max >= 2048 && !wonAndContinue) {
        setPhase("won");
      } else if (gameOver(ng2)) {
        setPhase("over");
      }
      return ng2;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, wonAndContinue]);

  useEffect(() => {
    if (activeMiniGame === "game_2048") startGame();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  useEffect(() => {
    if (activeMiniGame !== "game_2048") return;
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = {
        ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
        a: "left", d: "right", w: "up", s: "down",
      };
      if (map[e.key]) { e.preventDefault(); handleMove(map[e.key]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleMove, activeMiniGame]);

  useEffect(() => {
    if ((phase === "won" || phase === "over") && !xpAwarded) {
      const xp = Math.round((score / 50) * bonus);
      gainSkillXp("sk_learning",     Math.round(xp * 0.6));
      gainSkillXp("sk_programming",  Math.round(xp * 0.4));
      setXpAwarded(true);
    }
    if ((phase === "won" || phase === "over") && !moneyAwarded) {
      const money = Math.round((score / 50) * 0.5 * bonus);
      if (money > 0) modifyMoney(money);
      setMoneyAwarded(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    if (activeMiniGame === 'game_2048') modifyEnergy(-8);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  if (activeMiniGame !== "game_2048") return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) > Math.abs(dy)) handleMove(dx > 0 ? "right" : "left");
    else handleMove(dy > 0 ? "down" : "up");
    touchStart.current = null;
  };

  const DIRS: { label: string; dir: Dir; cls: string }[] = [
    { label: "▲", dir: "up",    cls: "col-start-2" },
    { label: "◀", dir: "left",  cls: "col-start-1 row-start-2" },
    { label: "▼", dir: "down",  cls: "col-start-2 row-start-2" },
    { label: "▶", dir: "right", cls: "col-start-3 row-start-2" },
  ];

  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/85 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">🧮 2048</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Home</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">Score</div>
              <div className="text-white font-black text-sm tabular-nums">{score}</div>
            </div>
            <div className="text-center">
              <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">Best</div>
              <div className="text-zinc-400 font-black text-sm tabular-nums">{best}</div>
            </div>
            <button onClick={startGame}
              className="bg-white/[0.06] hover:bg-white/10 border border-white/[0.08] text-zinc-300 rounded-lg px-3 py-1.5 text-[11px] font-black transition-all">
              New
            </button>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Game area */}
        <div className="flex-1 flex items-center justify-center gap-8 px-6 select-none">

          {/* Grid */}
          <div
            className="relative p-2.5 bg-zinc-800/60 rounded-2xl"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(4, 72px)" }}>
              {grid.flat().map((val, i) => (
                <div key={i} className={`w-[72px] h-[72px] rounded-xl flex items-center justify-center font-black transition-all duration-100 ${
                  val ? (TILE_COLORS[val] ?? "bg-amber-200 text-zinc-900") : "bg-zinc-700/40"
                }`} style={{ fontSize: val >= 1000 ? "18px" : val >= 100 ? "22px" : "26px" }}>
                  {val !== 0 ? val : ""}
                </div>
              ))}
            </div>

            {/* Won / Over overlay */}
            {(phase === "won" || phase === "over") && (
              <div className="absolute inset-0 bg-black/70 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center gap-3">
                <div className="text-4xl">{phase === "won" ? "🏆" : "💀"}</div>
                <div className="text-white font-black text-xl">{phase === "won" ? "You reached 2048!" : "Game Over"}</div>
                <div className="text-zinc-400 text-sm">Score: {score}</div>
                {Math.round((score / 50) * 0.5 * bonus) > 0 && (
                  <div className="text-emerald-400 font-black text-sm">+${Math.round((score / 50) * 0.5 * bonus)} earned</div>
                )}
                {phase === "won" && (
                  <button onClick={() => { setPhase("playing"); setWonAndContinue(true); }}
                    className="bg-amber-500/20 border border-amber-500/40 text-amber-300 font-black px-4 py-2 rounded-lg text-sm">
                    Keep Going →
                  </button>
                )}
                <button onClick={startGame}
                  className="bg-white/10 border border-white/20 text-white font-black px-4 py-2 rounded-lg text-sm">
                  New Game
                </button>
              </div>
            )}
          </div>

          {/* Side controls */}
          <div className="flex flex-col gap-6 items-center">
            {/* D-pad */}
            <div className="grid grid-cols-3 grid-rows-2 gap-1.5">
              {DIRS.map(({ label, dir, cls }) => (
                <button key={dir} onClick={() => handleMove(dir)}
                  className={`${cls} w-10 h-10 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.10] rounded-lg text-zinc-400 font-black text-sm transition-all active:scale-90`}>
                  {label}
                </button>
              ))}
            </div>

            {/* Tips */}
            <div className="text-center text-[10px] text-zinc-600 leading-relaxed">
              <div className="font-bold text-zinc-500 mb-1">Controls</div>
              Arrow keys / WASD<br />or use d-pad
            </div>

            {/* Target */}
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3 text-center">
              <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">Target</div>
              <div className="text-2xl font-black text-amber-400">2048</div>
            </div>

            {bonus > 1 && (
              <div className="text-[10px] text-amber-400/60 text-center">
                +{((bonus - 1) * 100).toFixed(0)}% location bonus
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
