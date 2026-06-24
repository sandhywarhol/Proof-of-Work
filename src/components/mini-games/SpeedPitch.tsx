"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

type Category = "Product" | "Tech" | "Finance" | "Web3";

interface WordDef { text: string; category: Category }
interface FallingWord extends WordDef {
  id: number;
  x: number;    // % from left (10–80)
  y: number;    // % from top (0–100)
  speed: number; // % per tick
  alive: boolean;
  selected: boolean;
}

const WORDS: WordDef[] = [
  { text: "MVP",          category: "Product"  },
  { text: "Roadmap",      category: "Product"  },
  { text: "Pivot",        category: "Product"  },
  { text: "Sprint",       category: "Product"  },
  { text: "Backlog",      category: "Product"  },
  { text: "OKR",          category: "Product"  },
  { text: "API",          category: "Tech"     },
  { text: "Deploy",       category: "Tech"     },
  { text: "Refactor",     category: "Tech"     },
  { text: "CI/CD",        category: "Tech"     },
  { text: "Debug",        category: "Tech"     },
  { text: "Migration",    category: "Tech"     },
  { text: "Runway",       category: "Finance"  },
  { text: "Valuation",    category: "Finance"  },
  { text: "Cap Table",    category: "Finance"  },
  { text: "Term Sheet",   category: "Finance"  },
  { text: "Revenue",      category: "Finance"  },
  { text: "Burn Rate",    category: "Finance"  },
  { text: "DAO",          category: "Web3"     },
  { text: "Gas Fee",      category: "Web3"     },
  { text: "Staking",      category: "Web3"     },
  { text: "Airdrop",      category: "Web3"     },
  { text: "Tokenomics",   category: "Web3"     },
  { text: "Whitepaper",   category: "Web3"     },
];

const CAT_COLORS: Record<Category, { bg: string; border: string; text: string }> = {
  Product: { bg: "bg-blue-500/20",   border: "border-blue-500/40",   text: "text-blue-300"   },
  Tech:    { bg: "bg-green-500/20",  border: "border-green-500/40",  text: "text-green-300"  },
  Finance: { bg: "bg-amber-500/20",  border: "border-amber-500/40",  text: "text-amber-300"  },
  Web3:    { bg: "bg-purple-500/20", border: "border-purple-500/40", text: "text-purple-300" },
};

const CATEGORIES: Category[] = ["Product", "Tech", "Finance", "Web3"];
const TOTAL_WORDS = 20;
const TICK_MS = 80;

const LOCATION_BONUS: Record<string, number> = {
  loc_coworking: 1.2, loc_workspace: 1.15, loc_web3_hub: 1.1, loc_cafe: 1.05,
  loc_home: 1.0, loc_bed: 1.0, loc_food_street: 1.0, loc_crypto_exchange: 1.0,
  loc_gym: 1.0, loc_market: 1.0, loc_park: 1.0, loc_game_center: 1.05,
};

let _id = 0;
const nextId = () => ++_id;

export default function SpeedPitch() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyMoney, modifyEnergy } = usePlayerStore();
  const { currentLocationId } = useLocationStore();
  const bonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  const [words,      setWords]      = useState<FallingWord[]>([]);
  const [score,      setScore]      = useState(0);
  const [correct,    setCorrect]    = useState(0);
  const [missed,     setMissed]     = useState(0);
  const [spawned,    setSpawned]    = useState(0);
  const [selected,   setSelected]   = useState<number | null>(null);
  const [phase,      setPhase]      = useState<"playing" | "ended">("playing");
  const [flashMsg,   setFlashMsg]   = useState<{ text: string; good: boolean } | null>(null);
  const [moneyEarned, setMoneyEarned] = useState(0);
  const wordPoolRef  = useRef<WordDef[]>([]);
  const spawnRef     = useRef(0);
  const correctRef   = useRef(0);
  const missedRef    = useRef(0);
  const scoreRef     = useRef(0);
  const tickRef      = useRef<ReturnType<typeof setInterval> | null>(null);
  const spawnTickRef = useRef(0);

  const flash = (text: string, good: boolean) => {
    setFlashMsg({ text, good });
    setTimeout(() => setFlashMsg(null), 900);
  };

  const endGame = useCallback(() => {
    if (tickRef.current) clearInterval(tickRef.current);
    setPhase("ended");
    const xp = Math.round(scoreRef.current * bonus);
    gainSkillXp("sk_communication",    Math.round(xp * 0.5));
    gainSkillXp("sk_time_management",  Math.round(xp * 0.5));
    const money = Math.round(scoreRef.current * 0.4 * bonus);
    setMoneyEarned(money);
    modifyMoney(money);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bonus]);

  useEffect(() => {
    if (activeMiniGame !== "speed_pitch") return;
    modifyEnergy(-15);
    // Shuffle a pool of TOTAL_WORDS words
    const pool = [...WORDS].sort(() => Math.random() - 0.5).slice(0, TOTAL_WORDS);
    wordPoolRef.current = pool;
    spawnRef.current = 0;
    correctRef.current = 0;
    missedRef.current = 0;
    scoreRef.current = 0;
    spawnTickRef.current = 0;
    setWords([]); setScore(0); setCorrect(0); setMissed(0); setSpawned(0);
    setSelected(null); setPhase("playing");

    tickRef.current = setInterval(() => {
      spawnTickRef.current += 1;
      const spawnInterval = Math.max(8, 20 - Math.floor(spawnRef.current / 4)); // faster over time

      setWords(prev => {
        let next = prev.map(w => ({ ...w, y: w.y + w.speed }));

        // Check fallen off
        const fallen = next.filter(w => w.alive && w.y > 100);
        fallen.forEach(() => {
          missedRef.current += 1;
          scoreRef.current = Math.max(0, scoreRef.current - 5);
        });
        if (fallen.length) {
          setMissed(missedRef.current);
          setScore(scoreRef.current);
        }
        next = next.filter(w => w.y <= 100);

        // Spawn new word
        if (spawnTickRef.current % spawnInterval === 0 && spawnRef.current < wordPoolRef.current.length) {
          const def = wordPoolRef.current[spawnRef.current];
          const speed = 0.4 + spawnRef.current * 0.03; // gets faster
          next = [...next, {
            ...def,
            id: nextId(),
            x: 10 + Math.random() * 65,
            y: 0,
            speed,
            alive: true,
            selected: false,
          }];
          spawnRef.current += 1;
          setSpawned(spawnRef.current);
        }

        return next;
      });

      // End condition: all words spawned and none remain on screen
      if (spawnRef.current >= wordPoolRef.current.length) {
        setWords(cur => {
          if (cur.length === 0) { setTimeout(endGame, 0); }
          return cur;
        });
      }
    }, TICK_MS);

    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  const selectWord = (id: number) => {
    setSelected(prev => prev === id ? null : id);
  };

  const assignCategory = (cat: Category) => {
    if (selected === null) return;
    setWords(prev => {
      const word = prev.find(w => w.id === selected);
      if (!word) { setSelected(null); return prev; }
      const isCorrect = word.category === cat;
      if (isCorrect) {
        correctRef.current += 1;
        scoreRef.current += 10 + Math.max(0, Math.floor((100 - word.y) / 10));
        setCorrect(correctRef.current);
        setScore(scoreRef.current);
        flash("✓ " + cat, true);
      } else {
        scoreRef.current = Math.max(0, scoreRef.current - 5);
        setScore(scoreRef.current);
        flash("✗ wrong!", false);
      }
      setSelected(null);
      return prev.filter(w => w.id !== selected);
    });
  };

  if (activeMiniGame !== "speed_pitch") return null;

  if (phase === "ended") {
    const xp = Math.round(scoreRef.current * bonus);
    const acc = spawned > 0 ? Math.round((correctRef.current / spawned) * 100) : 0;
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/85 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">{acc >= 80 ? "🏆" : acc >= 50 ? "💼" : "📋"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Speed Pitch — Done</div>
            <div className="text-3xl font-black text-white mb-1">{score} pts</div>
            <div className="text-zinc-500 text-sm mb-6">{correct} correct · {missed} missed · {acc}% accuracy</div>
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl px-6 py-4 mb-4 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">Communication</div>
                <div className="text-2xl font-black text-blue-300">+{Math.round(xp * 0.5)}</div>
              </div>
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">Time Mgmt</div>
                <div className="text-2xl font-black text-blue-300">+{Math.round(xp * 0.5)}</div>
              </div>
            </div>
            {moneyEarned > 0 && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-6 py-3 mb-4 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest mb-1">Reward</div>
                <div className="text-2xl font-black text-emerald-400">+${moneyEarned}</div>
              </div>
            )}
            <button onClick={closeMiniGame}
              className="bg-white text-black font-black px-8 py-3 rounded-xl hover:bg-zinc-100 transition-all text-sm">
              Continue →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/85 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">💼 Speed Pitch</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Coworking</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-zinc-400 text-[11px]">{correct} ✓ {missed} ✗</span>
            <span className="text-white font-black text-sm">{score} pts</span>
            <span className="text-zinc-600 text-[10px]">{spawned}/{TOTAL_WORDS}</span>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Arena */}
        <div className="flex-1 relative overflow-hidden">
          {/* Flash message */}
          {flashMsg && (
            <div className={`absolute top-4 left-1/2 -translate-x-1/2 z-10 text-sm font-black px-4 py-1.5 rounded-lg pointer-events-none ${
              flashMsg.good ? "text-emerald-400 bg-emerald-500/10" : "text-red-400 bg-red-500/10"
            }`}>
              {flashMsg.text}
            </div>
          )}

          {/* Hint */}
          {words.length === 0 && spawned < TOTAL_WORDS && (
            <div className="absolute inset-0 flex items-center justify-center text-zinc-700 text-sm font-bold">
              Words incoming...
            </div>
          )}

          {/* Falling words */}
          {words.map(w => {
            const c = CAT_COLORS[w.category];
            const isSelected = selected === w.id;
            return (
              <div
                key={w.id}
                onClick={() => selectWord(w.id)}
                className={`absolute px-3 py-1.5 rounded-xl text-sm font-black cursor-pointer select-none transition-all border ${
                  isSelected
                    ? "bg-white text-black border-white scale-105 shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                    : `${c.bg} ${c.border} ${c.text} hover:scale-105`
                }`}
                style={{ left: `${w.x}%`, top: `${w.y}%`, transform: "translateX(-50%)" }}
              >
                {w.text}
              </div>
            );
          })}
        </div>

        {/* Category buttons */}
        <div className="px-4 py-3 border-t border-white/[0.06] shrink-0">
          <div className="text-[10px] text-zinc-600 font-bold text-center mb-2 uppercase tracking-widest">
            {selected !== null ? "Assign selected word to category:" : "Tap a word first, then assign"}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {CATEGORIES.map(cat => {
              const c = CAT_COLORS[cat];
              return (
                <button key={cat} onClick={() => assignCategory(cat)}
                  disabled={selected === null}
                  className={`py-2.5 rounded-xl font-black text-sm border transition-all ${
                    selected !== null
                      ? `${c.bg} ${c.border} ${c.text} hover:opacity-90 active:scale-95`
                      : "bg-white/[0.03] border-white/[0.06] text-zinc-600 cursor-not-allowed"
                  }`}>
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
