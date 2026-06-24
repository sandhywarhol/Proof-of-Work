"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

const COLS = 10, ROWS = 18, CELL = 22;

type Color = string;
type Grid = (Color | null)[][];

interface PieceDef { shape: number[][]; color: string; label: string }

const PIECES: PieceDef[] = [
  { label: "ETH",  color: "#60a5fa", shape: [[1,1,1,1]] },                              // I
  { label: "BTC",  color: "#facc15", shape: [[1,1],[1,1]] },                             // O
  { label: "SOL",  color: "#a78bfa", shape: [[0,1,0],[1,1,1]] },                         // T
  { label: "ADA",  color: "#34d399", shape: [[0,1,1],[1,1,0]] },                         // S
  { label: "BNB",  color: "#f87171", shape: [[1,1,0],[0,1,1]] },                         // Z
  { label: "DOT",  color: "#fb923c", shape: [[1,0],[1,0],[1,1]] },                       // L
  { label: "LINK", color: "#38bdf8", shape: [[0,1],[0,1],[1,1]] },                       // J
];

interface ActivePiece { shape: number[][]; x: number; y: number; color: string; label: string }

function emptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function rotate(shape: number[][]): number[][] {
  const R = shape.length, C = shape[0].length;
  const out = Array.from({ length: C }, () => Array(R).fill(0));
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++)
      out[c][R - 1 - r] = shape[r][c];
  return out;
}

function isValid(grid: Grid, shape: number[][], px: number, py: number): boolean {
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nr = py + r, nc = px + c;
      if (nr >= ROWS || nc < 0 || nc >= COLS) return false;
      if (nr >= 0 && grid[nr][nc] !== null) return false;
    }
  return true;
}

function place(grid: Grid, shape: number[][], px: number, py: number, color: string): Grid {
  const ng = grid.map(row => [...row]);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nr = py + r, nc = px + c;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) ng[nr][nc] = color;
    }
  return ng;
}

function clearLines(grid: Grid): { grid: Grid; cleared: number } {
  const kept = grid.filter(row => row.some(c => c === null));
  const cleared = ROWS - kept.length;
  const blank = Array.from({ length: cleared }, () => Array(COLS).fill(null));
  return { grid: [...blank, ...kept], cleared };
}

function ghostY(grid: Grid, shape: number[][], px: number, py: number): number {
  let gy = py;
  while (isValid(grid, shape, px, gy + 1)) gy++;
  return gy;
}

function spawnPiece(): ActivePiece {
  const def = PIECES[Math.floor(Math.random() * PIECES.length)];
  return { shape: def.shape, x: Math.floor((COLS - def.shape[0].length) / 2), y: -1, color: def.color, label: def.label };
}

const LOCATION_BONUS: Record<string, number> = {
  loc_web3_hub: 1.25, loc_workspace: 1.15, loc_crypto_exchange: 1.1, loc_coworking: 1.1,
  loc_home: 1.0, loc_bed: 1.0, loc_cafe: 1.0, loc_food_street: 1.0,
  loc_gym: 1.0, loc_market: 1.0, loc_park: 1.0, loc_game_center: 1.15,
};

const LINE_PTS = [0, 100, 300, 500, 800];

export default function BlockDrop() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyMoney, modifyEnergy } = usePlayerStore();
  const { currentLocationId } = useLocationStore();
  const bonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  const [grid,    setGrid]    = useState<Grid>(emptyGrid);
  const [current, setCurrent] = useState<ActivePiece | null>(null);
  const [next,    setNext]    = useState<ActivePiece | null>(null);
  const [score,   setScore]   = useState(0);
  const [lines,   setLines]   = useState(0);
  const [level,   setLevel]   = useState(1);
  const [phase,   setPhase]   = useState<"idle" | "playing" | "over">("idle");
  const [xpEarned,setXpEarned]=useState(0);

  const gridRef    = useRef<Grid>(emptyGrid());
  const currentRef = useRef<ActivePiece | null>(null);
  const phaseRef   = useRef<"idle" | "playing" | "over">("idle");
  const linesRef   = useRef(0);
  const scoreRef   = useRef(0);
  const dropTimer  = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopDrop = () => { if (dropTimer.current) { clearInterval(dropTimer.current); dropTimer.current = null; } };

  // Energy cost on open
  useEffect(() => {
    if (activeMiniGame === 'block_drop') modifyEnergy(-5);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  // Reset to idle on reopen; stop timers on close
  useEffect(() => {
    if (activeMiniGame === "block_drop") {
      stopDrop();
      gridRef.current = emptyGrid();
      currentRef.current = null;
      phaseRef.current = "idle";
      linesRef.current = 0;
      scoreRef.current = 0;
      setGrid(emptyGrid());
      setCurrent(null); setNext(null);
      setScore(0); setLines(0); setLevel(1); setXpEarned(0);
      setPhase("idle");
    }
    return () => stopDrop(); // always stop drop timer when activeMiniGame changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  const endGame = useCallback(() => {
    stopDrop();
    phaseRef.current = "over";
    setPhase("over");
    const xp = Math.round((scoreRef.current / 20 + linesRef.current * 5) * bonus);
    gainSkillXp("sk_web3_fundamentals", Math.round(xp * 0.6));
    gainSkillXp("sk_programming",       Math.round(xp * 0.4));
    setXpEarned(xp);
    const money = Math.round((scoreRef.current / 20 + linesRef.current * 0.5) * bonus);
    if (money > 0) modifyMoney(money);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bonus]);

  const lockPiece = useCallback((piece: ActivePiece, g: Grid) => {
    const ng = place(g, piece.shape, piece.x, piece.y, piece.color);
    const { grid: cleared, cleared: n } = clearLines(ng);
    const pts = LINE_PTS[Math.min(n, 4)] * linesRef.current / 10 + LINE_PTS[Math.min(n, 4)];
    scoreRef.current += Math.round(pts);
    linesRef.current += n;
    const newLevel = Math.floor(linesRef.current / 10) + 1;
    gridRef.current = cleared;
    setGrid(cleared);
    setScore(scoreRef.current);
    setLines(linesRef.current);
    setLevel(newLevel);

    const np = spawnPiece();
    if (!isValid(cleared, np.shape, np.x, 0)) {
      endGame();
      return;
    }
    currentRef.current = np;
    setCurrent(np);
    setNext(spawnPiece());
  }, [endGame]);

  const moveDown = useCallback(() => {
    const p = currentRef.current;
    if (!p || phaseRef.current !== "playing") return;
    const ny = p.y + 1;
    if (isValid(gridRef.current, p.shape, p.x, ny)) {
      const np = { ...p, y: ny };
      currentRef.current = np;
      setCurrent(np);
    } else {
      lockPiece(p, gridRef.current);
    }
  }, [lockPiece]);

  const startGame = () => {
    stopDrop();
    gridRef.current = emptyGrid();
    linesRef.current = 0;
    scoreRef.current = 0;
    setGrid(emptyGrid());
    setScore(0); setLines(0); setLevel(1); setXpEarned(0);
    const p = spawnPiece();
    currentRef.current = p;
    phaseRef.current = "playing";
    setCurrent(p);
    setNext(spawnPiece());
    setPhase("playing");
  };

  // Fall interval
  useEffect(() => {
    if (phase !== "playing") { stopDrop(); return; }
    const speed = Math.max(100, 800 - (level - 1) * 60);
    dropTimer.current = setInterval(moveDown, speed);
    return () => stopDrop();
  }, [phase, level, moveDown]);

  // Keyboard
  useEffect(() => {
    if (activeMiniGame !== "block_drop") return;
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== "playing") return;
      const p = currentRef.current;
      if (!p) return;
      let np: ActivePiece | null = null;

      if (e.key === "ArrowLeft"  || e.key === "a") {
        if (isValid(gridRef.current, p.shape, p.x - 1, p.y)) np = { ...p, x: p.x - 1 };
      } else if (e.key === "ArrowRight" || e.key === "d") {
        if (isValid(gridRef.current, p.shape, p.x + 1, p.y)) np = { ...p, x: p.x + 1 };
      } else if (e.key === "ArrowUp" || e.key === "w") {
        const rot = rotate(p.shape);
        if (isValid(gridRef.current, rot, p.x, p.y)) np = { ...p, shape: rot };
        else if (isValid(gridRef.current, rot, p.x - 1, p.y)) np = { ...p, shape: rot, x: p.x - 1 };
        else if (isValid(gridRef.current, rot, p.x + 1, p.y)) np = { ...p, shape: rot, x: p.x + 1 };
      } else if (e.key === "ArrowDown" || e.key === "s") {
        moveDown();
      } else if (e.key === " ") {
        // Hard drop
        let gy = p.y;
        while (isValid(gridRef.current, p.shape, p.x, gy + 1)) gy++;
        lockPiece({ ...p, y: gy }, gridRef.current);
      }

      if (np) { currentRef.current = np; setCurrent(np); }
      if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," "].includes(e.key)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeMiniGame, moveDown, lockPiece]);

  const handleBtn = (action: "left" | "right" | "rotate" | "down" | "drop") => {
    const p = currentRef.current;
    if (!p || phaseRef.current !== "playing") return;
    let np: ActivePiece | null = null;
    if (action === "left"   && isValid(gridRef.current, p.shape, p.x - 1, p.y)) np = { ...p, x: p.x - 1 };
    if (action === "right"  && isValid(gridRef.current, p.shape, p.x + 1, p.y)) np = { ...p, x: p.x + 1 };
    if (action === "down")  { moveDown(); return; }
    if (action === "rotate") {
      const rot = rotate(p.shape);
      if (isValid(gridRef.current, rot, p.x, p.y)) np = { ...p, shape: rot };
    }
    if (action === "drop") {
      let gy = p.y;
      while (isValid(gridRef.current, p.shape, p.x, gy + 1)) gy++;
      lockPiece({ ...p, y: gy }, gridRef.current); return;
    }
    if (np) { currentRef.current = np; setCurrent(np); }
  };

  if (activeMiniGame !== "block_drop") return null;

  // Build display grid
  const displayGrid = grid.map(row => [...row]);
  const gy = current ? ghostY(gridRef.current, current.shape, current.x, current.y) : 0;
  // Draw ghost
  if (current && phase === "playing") {
    for (let r = 0; r < current.shape.length; r++)
      for (let c = 0; c < current.shape[r].length; c++) {
        if (!current.shape[r][c]) continue;
        const nr = gy + r, nc = current.x + c;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !displayGrid[nr][nc])
          displayGrid[nr][nc] = "ghost";
      }
    // Draw piece
    for (let r = 0; r < current.shape.length; r++)
      for (let c = 0; c < current.shape[r].length; c++) {
        if (!current.shape[r][c]) continue;
        const nr = current.y + r, nc = current.x + c;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS)
          displayGrid[nr][nc] = current.color;
      }
  }

  const BtnCls = "w-10 h-10 bg-white/[0.06] hover:bg-white/[0.12] active:scale-90 border border-white/[0.10] rounded-lg text-zinc-400 font-black text-sm transition-all";

  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/85 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">🧱 Block Drop</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Web3 Hub</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-zinc-500 text-xs">Lv.{level}</span>
            <span className="text-zinc-400 text-xs">{lines} lines</span>
            <span className="text-white font-black text-sm">{score}</span>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center gap-6 px-4 py-2">

          {/* Game grid */}
          <div className="relative" style={{ width: COLS * CELL, height: ROWS * CELL }}>
            <div className="absolute inset-0 bg-zinc-900/60 rounded-lg border border-zinc-700/40"
              style={{ display: "grid", gridTemplateColumns: `repeat(${COLS}, ${CELL}px)` }}>
              {displayGrid.flat().map((cell, i) => (
                <div key={i} className="border border-zinc-800/30 relative overflow-hidden"
                  style={{ width: CELL, height: CELL }}>
                  {cell && cell !== "ghost" && (
                    <div className="absolute inset-0.5 rounded-sm" style={{ backgroundColor: cell, boxShadow: `inset 0 1px 0 rgba(255,255,255,0.3)` }} />
                  )}
                  {cell === "ghost" && (
                    <div className="absolute inset-0.5 rounded-sm border border-white/20 bg-white/5" />
                  )}
                </div>
              ))}
            </div>

            {/* Overlay: idle / over */}
            {(phase === "idle" || phase === "over") && (
              <div className="absolute inset-0 bg-black/70 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-3">
                {phase === "over" && (
                  <>
                    <div className="text-3xl">💀</div>
                    <div className="text-white font-black text-lg">Game Over</div>
                    <div className="text-zinc-400 text-sm">Score: {score}</div>
                    <div className="text-zinc-500 text-xs">{lines} lines · Lv.{level}</div>
                    {xpEarned > 0 && <div className="text-purple-300 text-sm font-black">+{xpEarned} XP</div>}
                    {score > 0 && (
                      <div className="text-emerald-400 text-sm font-black">+${Math.round((score / 20 + lines * 0.5) * bonus)} earned</div>
                    )}
                  </>
                )}
                <button onClick={startGame}
                  className="bg-white text-black font-black px-6 py-2.5 rounded-xl text-sm hover:bg-zinc-100 transition-all">
                  {phase === "idle" ? "▶ Start" : "▶ Retry"}
                </button>
                {phase === "over" && (
                  <button onClick={closeMiniGame}
                    className="bg-white/[0.06] border border-white/[0.10] text-zinc-400 font-black px-6 py-2 rounded-xl text-sm">
                    Exit
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Side panel */}
          <div className="flex flex-col gap-5 w-36 shrink-0">

            {/* Next piece */}
            <div>
              <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1.5">Next</div>
              <div className="bg-zinc-900/60 border border-zinc-700/40 rounded-lg p-2 min-h-[60px] flex flex-col items-center justify-center gap-1">
                {next && (
                  <>
                    {next.shape.map((row, r) => (
                      <div key={r} className="flex">
                        {row.map((v, c) => (
                          <div key={c} style={{ width: CELL - 2, height: CELL - 2 }}>
                            {v ? <div className="rounded-sm m-0.5" style={{ backgroundColor: next.color, width: CELL - 6, height: CELL - 6, boxShadow: `inset 0 1px 0 rgba(255,255,255,0.3)` }} /> : null}
                          </div>
                        ))}
                      </div>
                    ))}
                    <div className="text-[9px] font-black mt-0.5" style={{ color: next.color }}>{next.label}</div>
                  </>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="space-y-2">
              {[["Level", level], ["Lines", lines], ["Score", score]].map(([k, v]) => (
                <div key={k as string}>
                  <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">{k}</div>
                  <div className="text-white font-black text-sm">{v}</div>
                </div>
              ))}
            </div>

            {/* On-screen controls */}
            {phase === "playing" && (
              <div className="flex flex-col gap-1.5">
                <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest mb-0.5">Controls</div>
                <button onClick={() => handleBtn("rotate")} className={BtnCls}>↻</button>
                <div className="flex gap-1.5">
                  <button onClick={() => handleBtn("left")}  className={BtnCls}>◀</button>
                  <button onClick={() => handleBtn("down")}  className={BtnCls}>▼</button>
                  <button onClick={() => handleBtn("right")} className={BtnCls}>▶</button>
                </div>
                <button onClick={() => handleBtn("drop")}
                  className="w-full py-1.5 bg-indigo-500/20 hover:bg-indigo-500/40 border border-indigo-500/30 text-indigo-300 font-black text-xs rounded-lg transition-all active:scale-95">
                  DROP ↓↓
                </button>
                <div className="text-[9px] text-zinc-700 mt-1">Arrow keys / WASD<br />Space = hard drop</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
