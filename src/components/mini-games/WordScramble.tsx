"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { Flame, RotateCcw, X } from "lucide-react";

/* ── Word bank ── */
interface Word {
  word: string;
  hint: string;
  category: string;
}

const WORDS: Word[] = [
  { word: "BLOCKCHAIN",    category: "Core",      hint: "Distributed ledger that records all transactions immutably." },
  { word: "CONSENSUS",     category: "Mechanism", hint: "Agreement protocol that lets nodes validate the same truth." },
  { word: "VALIDATOR",     category: "Role",      hint: "Node that verifies and signs blocks in Proof-of-Stake." },
  { word: "LIQUIDITY",     category: "DeFi",      hint: "How easily an asset can be bought or sold without price impact." },
  { word: "STAKING",       category: "Mechanism", hint: "Locking tokens to help secure a network and earn rewards." },
  { word: "GOVERNANCE",    category: "DAO",       hint: "On-chain voting system for protocol decisions and upgrades." },
  { word: "SOLIDITY",      category: "Code",      hint: "The programming language for writing Ethereum smart contracts." },
  { word: "PROTOCOL",      category: "Core",      hint: "The rules and standards that govern a blockchain network." },
  { word: "TOKENOMICS",    category: "Finance",   hint: "The economic model and supply design of a cryptocurrency." },
  { word: "WHITEPAPER",    category: "Research",  hint: "Technical document outlining a project's vision and mechanics." },
  { word: "CRYPTOGRAPHY",  category: "Security",  hint: "Mathematical techniques used to secure data and transactions." },
  { word: "LEDGER",        category: "Core",      hint: "The record of all transactions on a blockchain network." },
];

const LOCATION_BONUS: Record<string, number> = {
  loc_home: 1.0,   loc_bed: 1.0,
  loc_workspace: 1.05, loc_coworking: 1.1,
  loc_cafe: 1.1,   loc_food_street: 1.0,
  loc_web3_hub: 1.15, loc_crypto_exchange: 1.05,
  loc_gym: 1.0,    loc_market: 1.0,
  loc_park: 1.0,   loc_game_center: 1.05,
};

const TIME_PER_WORD = 22;

type Phase = "playing" | "feedback" | "ended";

function shuffleWord(word: string): string[] {
  const arr = word.split("");
  let shuffled = [...arr];
  let attempts = 0;
  do {
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    attempts++;
  } while (shuffled.join("") === word && attempts < 20);
  return shuffled;
}

export default function WordScramble() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, skills, modifyMoney, modifyEnergy } = usePlayerStore();
  const { currentLocationId } = useLocationStore();

  const [wordIdx, setWordIdx] = useState(0);
  const [phase,   setPhase]   = useState<Phase>("playing");
  /* pool: { char, used }, slots: pool-index | null */
  const [pool,  setPool]  = useState<{ char: string; used: boolean }[]>([]);
  const [slots, setSlots] = useState<(number | null)[]>([]);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_WORD);
  const [score,    setScore]    = useState(0);
  const [streak,   setStreak]   = useState(0);
  const [correct,  setCorrect]  = useState(0);
  const [lastOk,   setLastOk]   = useState<boolean | null>(null);
  const [xp,          setXp]          = useState(0);
  const [moneyEarned, setMoneyEarned] = useState(0);
  const [animKey,     setAnimKey]     = useState(0);

  const feedbackTimer = useRef<NodeJS.Timeout | null>(null);

  const locationBonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  useEffect(() => {
    if (activeMiniGame === 'word_scramble') modifyEnergy(-8);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);
  const web3Level     = skills["sk_web3_fundamentals"]?.level ?? 0;
  const total         = WORDS.length;
  const current       = WORDS[wordIdx];

  /* ── Init / advance word ── */
  const initWord = useCallback((idx: number) => {
    const shuffled = shuffleWord(WORDS[idx].word);
    setPool(shuffled.map(c => ({ char: c, used: false })));
    setSlots(new Array(WORDS[idx].word.length).fill(null));
    setTimeLeft(TIME_PER_WORD);
    setPhase("playing");
    setAnimKey(k => k + 1);
  }, []);

  useEffect(() => { initWord(0); }, [initWord]);

  /* ── Timer countdown ── */
  useEffect(() => {
    if (phase !== "playing") return;
    if (timeLeft <= 0) { doCheck(null); return; }
    const t = setTimeout(() => setTimeLeft(tl => tl - 1), 1000);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  /* ── Check answer ── */
  const doCheck = (slotsOverride: (number | null)[] | null) => {
    const s = slotsOverride ?? slots;
    const answer = s.map(i => (i !== null ? pool[i].char : "")).join("");
    const ok = answer === current.word;
    setLastOk(ok);
    if (ok) {
      const streakBonus = Math.min(streak + 1, 5) * 3;
      const timeBonus   = Math.floor(timeLeft * 0.5);
      setScore(sc => sc + 15 + streakBonus + timeBonus);
      setStreak(st => st + 1);
      setCorrect(c => c + 1);
    } else {
      setScore(sc => Math.max(0, sc - 3));
      setStreak(0);
    }
    setPhase("feedback");
    feedbackTimer.current = setTimeout(advance, 2000);
  };

  const advance = () => {
    if (wordIdx + 1 >= total) endGame();
    else { setWordIdx(i => i + 1); initWord(wordIdx + 1); }
  };

  const endGame = () => {
    setPhase("ended");
    const base = 20;
    const pctBonus = Math.round((correct / total) * 60);
    const total_xp = Math.round((base + pctBonus + score / 5) * locationBonus);
    setXp(total_xp);
    gainSkillXp("sk_learning",           Math.round(total_xp * 0.5));
    gainSkillXp("sk_web3_fundamentals",  Math.round(total_xp * 0.5));
    const money = Math.round((correct / total) * 15 * locationBonus);
    setMoneyEarned(money);
    modifyMoney(money);
  };

  useEffect(() => () => { if (feedbackTimer.current) clearTimeout(feedbackTimer.current); }, []);

  /* ── Tile interactions ── */
  const clickPool = (pi: number) => {
    if (phase !== "playing" || pool[pi].used) return;
    const si = slots.indexOf(null);
    if (si === -1) return;
    const newPool = pool.map((p, i) => i === pi ? { ...p, used: true } : p);
    const newSlots = [...slots]; newSlots[si] = pi;
    setPool(newPool); setSlots(newSlots);
    if (!newSlots.includes(null)) doCheck(newSlots);
  };

  const clickSlot = (si: number) => {
    if (phase !== "playing" || slots[si] === null) return;
    const pi = slots[si]!;
    const newPool  = pool.map((p, i)  => i === pi ? { ...p, used: false } : p);
    const newSlots = slots.map((s, i) => i === si ? null : s);
    setPool(newPool); setSlots(newSlots);
  };

  const clearAll = () => {
    setPool(pool.map(p => ({ ...p, used: false })));
    setSlots(new Array(current.word.length).fill(null));
  };

  if (activeMiniGame !== "word_scramble") return null;

  /* ── END SCREEN ── */
  if (phase === "ended") {
    const pct = Math.round((correct / total) * 100);
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/85 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">{pct >= 80 ? "🧠" : pct >= 55 ? "📚" : "💡"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Word Scramble — Complete</div>
            <div className="text-3xl font-black text-white mb-1">{correct} / {total} correct</div>
            <div className="text-zinc-500 text-sm mb-6">Score: {score} pts · {pct}% accuracy</div>
            <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl px-6 py-4 mb-4 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">sk_learning</div>
                <div className="text-2xl font-black text-violet-300">+{Math.round(xp * 0.5)}</div>
              </div>
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">sk_web3</div>
                <div className="text-2xl font-black text-violet-300">+{Math.round(xp * 0.5)}</div>
              </div>
            </div>
            {moneyEarned > 0 && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-6 py-3 mb-4 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest mb-1">Reward</div>
                <div className="text-2xl font-black text-emerald-400">+${moneyEarned}</div>
              </div>
            )}
            {locationBonus > 1 && (
              <div className="text-[10px] text-amber-400/70 mb-4">+{((locationBonus - 1) * 100).toFixed(0)}% location bonus</div>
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

  /* ── PLAYING / FEEDBACK ── */
  const timerPct  = (timeLeft / TIME_PER_WORD) * 100;
  const timerColor = timeLeft > 10 ? "bg-emerald-400" : timeLeft > 5 ? "bg-yellow-400" : "bg-red-400";

  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/85 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">🔤 Word Scramble</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Study Session</span>
          </div>
          <div className="flex items-center gap-4">
            {streak > 0 && (
              <div className="flex items-center gap-1 text-orange-400 font-black text-sm">
                <Flame size={14} /> {streak}
              </div>
            )}
            <div className={`text-sm font-black tabular-nums ${timeLeft <= 5 ? "text-red-400 animate-pulse" : timeLeft <= 10 ? "text-yellow-400" : "text-white"}`}>
              ⏱ {timeLeft}s
            </div>
            <div className="text-zinc-500 text-[11px] font-bold">{wordIdx + 1} / {total}</div>
            <div className="text-white font-black text-sm">{score} pts</div>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Timer bar */}
        <div className="h-1 bg-white/[0.04] shrink-0">
          <div className={`h-full ${timerColor} transition-all duration-1000`} style={{ width: `${timerPct}%` }} />
        </div>

        {/* ── Game area ── */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-8 relative overflow-hidden">

          {/* Feedback overlay */}
          {phase === "feedback" && (
            <div className={`absolute inset-0 flex flex-col items-center justify-center z-10 ${lastOk ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
              <div className="text-6xl mb-3">{lastOk ? "✅" : "❌"}</div>
              <div className={`text-xl font-black ${lastOk ? "text-emerald-400" : "text-red-400"}`}>
                {lastOk ? `+${15 + Math.min(streak, 5) * 3} pts${streak >= 2 ? ` 🔥` : ""}` : "Time's up!"}
              </div>
              <div className="text-3xl font-black text-white mt-3 tracking-widest">{current.word}</div>
              <div className="text-zinc-500 text-sm mt-2 text-center max-w-md">{current.hint}</div>
            </div>
          )}

          {/* Word info */}
          <div key={animKey} className="text-center" style={{ animation: "slideUp 0.25s ease-out" }}>
            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest border border-white/[0.06] px-2 py-0.5 rounded-full">
                {current.category}
              </span>
              {web3Level >= 3 && (
                <span className="text-[9px] text-amber-400/70">
                  💡 {current.hint}
                </span>
              )}
            </div>
            {web3Level < 3 && (
              <div className="text-zinc-600 text-[11px] italic">{current.hint}</div>
            )}
          </div>

          {/* Answer slots */}
          <div className="flex flex-wrap gap-2 justify-center">
            {slots.map((pi, si) => (
              <button
                key={si}
                onClick={() => clickSlot(si)}
                className={`w-11 h-11 rounded-xl font-black text-lg border transition-all ${
                  pi !== null
                    ? "bg-blue-500/15 border-blue-500/35 text-white hover:bg-red-500/10 hover:border-red-500/25 active:scale-95 cursor-pointer"
                    : "bg-white/[0.02] border-white/[0.06] border-dashed text-zinc-700 cursor-default"
                }`}
              >
                {pi !== null ? pool[pi].char : ""}
              </button>
            ))}
          </div>

          {/* Divider */}
          <div className="w-full max-w-md h-px bg-white/[0.06]" />

          {/* Scrambled pool */}
          <div className="flex flex-wrap gap-2.5 justify-center max-w-lg">
            {pool.map((tile, pi) => (
              <button
                key={pi}
                onClick={() => clickPool(pi)}
                disabled={tile.used || phase !== "playing"}
                className={`w-11 h-11 rounded-xl font-black text-lg border transition-all ${
                  tile.used
                    ? "bg-white/[0.01] border-white/[0.03] text-transparent cursor-default"
                    : "bg-white/[0.07] hover:bg-white/[0.13] border-white/[0.13] text-white hover:-translate-y-0.5 active:scale-95 cursor-pointer shadow-sm"
                }`}
              >
                {!tile.used && tile.char}
              </button>
            ))}
          </div>

          {/* Controls */}
          <button
            onClick={clearAll}
            disabled={phase !== "playing" || slots.every(s => s === null)}
            className="flex items-center gap-1.5 text-zinc-600 hover:text-white text-[11px] font-black uppercase tracking-widest transition-colors disabled:opacity-20"
          >
            <RotateCcw size={11} /> Clear
          </button>
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-1.5 pb-4 shrink-0">
          {WORDS.map((_, i) => (
            <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all ${
              i < wordIdx ? "bg-emerald-400" : i === wordIdx ? "bg-white" : "bg-white/[0.1]"
            }`} />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </div>
  );
}
