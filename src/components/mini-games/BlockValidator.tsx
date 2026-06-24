"use client";

import { useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { CheckCircle, XCircle, Flame, Zap, X } from "lucide-react";

/* ── Transaction data ── */
type Verdict = "approve" | "reject";

interface TxField {
  key: string;
  value: string;
  flag?: string; // red flag text, shown conditionally
}

interface Transaction {
  id: string;
  hash: string;
  fields: TxField[];
  verdict: Verdict;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
}

const TRANSACTIONS: Transaction[] = [
  {
    id: "tx1", hash: "0x4f2a9b1c3d8e5f7a",
    verdict: "approve", difficulty: "easy",
    explanation: "Clean transfer — valid addresses, standard gas (21,000), fresh nonce.",
    fields: [
      { key: "FROM",   value: "0xA1b2C3d4E5f6A7b8..." },
      { key: "TO",     value: "0xF9e8D7c6B5a4F3e2..." },
      { key: "AMOUNT", value: "0.5 ETH" },
      { key: "GAS",    value: "21,000" },
      { key: "NONCE",  value: "#47" },
    ],
  },
  {
    id: "tx2", hash: "0x7c3e1a9b4d2f8e5c",
    verdict: "approve", difficulty: "easy",
    explanation: "Contract interaction (DEX swap) — higher gas is expected and valid.",
    fields: [
      { key: "FROM",     value: "0xB2c3D4e5F6a7B8c9..." },
      { key: "TO",       value: "0xUniswapV3Router..." },
      { key: "AMOUNT",   value: "100 USDC" },
      { key: "GAS",      value: "85,000" },
      { key: "NONCE",    value: "#12" },
      { key: "FUNCTION", value: "exactInputSingle()" },
    ],
  },
  {
    id: "tx3", hash: "0x2d8f3a5c7b1e9d4f",
    verdict: "approve", difficulty: "easy",
    explanation: "ERC-20 token transfer — gas ~65k is normal for token transfers.",
    fields: [
      { key: "FROM",   value: "0xC3d4E5f6A7b8C9d0..." },
      { key: "TO",     value: "0xD4e5F6a7B8c9D0e1..." },
      { key: "AMOUNT", value: "1,000 USDT" },
      { key: "GAS",    value: "65,000" },
      { key: "NONCE",  value: "#3" },
    ],
  },
  {
    id: "tx4", hash: "0x9e1a5c3f7b2d8e4a",
    verdict: "approve", difficulty: "medium",
    explanation: "Micro-payment — small amounts are perfectly valid on-chain.",
    fields: [
      { key: "FROM",   value: "0xE5f6A7b8C9d0E1f2..." },
      { key: "TO",     value: "0xF6a7B8c9D0e1F2a3..." },
      { key: "AMOUNT", value: "0.001 ETH" },
      { key: "GAS",    value: "21,000" },
      { key: "NONCE",  value: "#8" },
    ],
  },
  {
    id: "tx5", hash: "0x3b7d9c1e4f2a8b5c",
    verdict: "reject", difficulty: "easy",
    explanation: "Sending 5 ETH to the null address (0x000...) destroys it permanently. Likely a mistake.",
    fields: [
      { key: "FROM",   value: "0xA7b8C9d0E1f2A3b4..." },
      { key: "TO",     value: "0x0000000000000000000000000000000000000000", flag: "NULL ADDRESS — funds burned permanently" },
      { key: "AMOUNT", value: "5 ETH" },
      { key: "GAS",    value: "21,000" },
      { key: "NONCE",  value: "#15" },
    ],
  },
  {
    id: "tx6", hash: "0x5c2f8a1b9d3e7c4f",
    verdict: "reject", difficulty: "easy",
    explanation: "Negative amounts are cryptographically invalid — this is an attempted exploit.",
    fields: [
      { key: "FROM",   value: "0xB8c9D0e1F2a3B4c5..." },
      { key: "TO",     value: "0xC9d0E1f2A3b4C5d6..." },
      { key: "AMOUNT", value: "-2.5 ETH", flag: "NEGATIVE AMOUNT — invalid value" },
      { key: "GAS",    value: "21,000" },
      { key: "NONCE",  value: "#22" },
    ],
  },
  {
    id: "tx7", hash: "0x8a4c2e6f1b3d9c7a",
    verdict: "reject", difficulty: "easy",
    explanation: "Zero gas means no miner will ever include this. The transaction is stuck forever.",
    fields: [
      { key: "FROM",   value: "0xD0e1F2a3B4c5D6e7..." },
      { key: "TO",     value: "0xE1f2A3b4C5d6E7f8..." },
      { key: "AMOUNT", value: "0.3 ETH" },
      { key: "GAS",    value: "0", flag: "ZERO GAS — transaction will never be mined" },
      { key: "NONCE",  value: "#5" },
    ],
  },
  {
    id: "tx8", hash: "0x6f3a1c9e4b7d2f8a",
    verdict: "reject", difficulty: "medium",
    explanation: "Nonce #47 was already spent (tx1). This is a replay attack — reusing a signed transaction.",
    fields: [
      { key: "FROM",   value: "0xF2a3B4c5D6e7F8a9..." },
      { key: "TO",     value: "0xA3b4C5d6E7f8A9b0..." },
      { key: "AMOUNT", value: "1.2 ETH" },
      { key: "GAS",    value: "21,000" },
      { key: "NONCE",  value: "#47", flag: "NONCE ALREADY USED — replay attack!" },
    ],
  },
  {
    id: "tx9", hash: "0x1d5b8c2f4a9e7c3b",
    verdict: "reject", difficulty: "medium",
    explanation: "Minimum gas for an ETH transfer is 21,000. At 5,000 the base cost isn't covered.",
    fields: [
      { key: "FROM",   value: "0xB4c5D6e7F8a9B0c1..." },
      { key: "TO",     value: "0xC5d6E7f8A9b0C1d2..." },
      { key: "AMOUNT", value: "0.8 ETH" },
      { key: "GAS",    value: "5,000", flag: "GAS TOO LOW — minimum is 21,000" },
      { key: "NONCE",  value: "#31" },
    ],
  },
  {
    id: "tx10", hash: "0x7e9a3c1f8b5d2e4c",
    verdict: "reject", difficulty: "hard",
    explanation: "A brand-new wallet sending $2.3B in a single tx is a massive red flag — likely a hack or wash trade.",
    fields: [
      { key: "FROM",     value: "0xNEW_WALLET (0 history)", flag: "NEW WALLET — zero prior transactions" },
      { key: "TO",       value: "0xE7f8A9b0C1d2E3f4..." },
      { key: "AMOUNT",   value: "45,000 ETH (~$2.3B)", flag: "SUSPICIOUS AMOUNT — $2.3B from new wallet" },
      { key: "GAS",      value: "21,000" },
      { key: "NONCE",    value: "#1" },
    ],
  },
  {
    id: "tx11", hash: "0x4f1a8e5c2b9d7f3a",
    verdict: "reject", difficulty: "medium",
    explanation: "FROM and TO are identical — this moves nothing and wastes gas fees.",
    fields: [
      { key: "FROM",   value: "0xF8a9B0c1D2e3F4a5..." },
      { key: "TO",     value: "0xF8a9B0c1D2e3F4a5...", flag: "SELF-TRANSFER — same as FROM address" },
      { key: "AMOUNT", value: "3 ETH" },
      { key: "GAS",    value: "21,000" },
      { key: "NONCE",  value: "#19" },
    ],
  },
  {
    id: "tx12", hash: "0x2c6d8a4e1f9b5c7e",
    verdict: "reject", difficulty: "hard",
    explanation: "Zero value with no data payload is meaningless — burns gas for absolutely nothing.",
    fields: [
      { key: "FROM",   value: "0xA9b0C1d2E3f4A5b6..." },
      { key: "TO",     value: "0xB0c1D2e3F4a5B6c7..." },
      { key: "AMOUNT", value: "0 ETH", flag: "ZERO AMOUNT — no value, no data" },
      { key: "GAS",    value: "21,000" },
      { key: "NONCE",  value: "#67" },
      { key: "DATA",   value: "0x (empty)" },
    ],
  },
];

const DIFFICULTY_COLOR = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" };
const DIFFICULTY_LABEL = { easy: "Basic", medium: "Intermediate", hard: "Advanced" };

const LOCATION_BONUS: Record<string, number> = {
  loc_home: 1.0,   loc_bed: 1.0,
  loc_workspace: 1.1, loc_coworking: 1.1,
  loc_cafe: 1.05,  loc_food_street: 1.0,
  loc_web3_hub: 1.2, loc_crypto_exchange: 1.15,
  loc_gym: 1.0,    loc_market: 1.0,
  loc_park: 1.0,   loc_game_center: 1.0,
};

type Phase = "playing" | "feedback" | "ended";

export default function BlockValidator() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, skills, modifyMoney, modifyEnergy } = usePlayerStore();
  const { currentLocationId } = useLocationStore();

  const [phase, setPhase]     = useState<Phase>("playing");
  const [idx, setIdx]         = useState(0);
  const [score, setScore]     = useState(0);
  const [streak, setStreak]   = useState(0);
  const [correct, setCorrect] = useState(0);
  const [lastOk, setLastOk]   = useState<boolean | null>(null);
  const [xp, setXp]               = useState(0);
  const [moneyEarned, setMoneyEarned] = useState(0);
  const [animKey, setAnimKey]     = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const locationBonus  = LOCATION_BONUS[currentLocationId] ?? 1.0;

  useEffect(() => {
    if (activeMiniGame === 'block_validator') modifyEnergy(-10);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);
  const web3Level      = skills["sk_web3_fundamentals"]?.level ?? 0;
  const showFlags      = web3Level >= 2; // flags visible at Lv.2+
  const total          = TRANSACTIONS.length;
  const tx             = TRANSACTIONS[idx];

  const advance = () => {
    if (idx + 1 >= total) {
      endGame();
    } else {
      setIdx(i => i + 1);
      setPhase("playing");
      setAnimKey(k => k + 1);
    }
  };

  const endGame = () => {
    setPhase("ended");
    const earned = Math.round((score + correct * 5) * locationBonus);
    setXp(earned);
    gainSkillXp("sk_web3_fundamentals", Math.round(earned * 0.6));
    gainSkillXp("sk_programming",       Math.round(earned * 0.25));
    gainSkillXp("sk_learning",          Math.round(earned * 0.15));
    const money = Math.round((correct / total) * 20 * locationBonus);
    setMoneyEarned(money);
    modifyMoney(money);
  };

  const choose = (verdict: Verdict) => {
    if (phase !== "playing") return;
    const ok = verdict === tx.verdict;
    setLastOk(ok);

    if (ok) {
      const streakBonus    = Math.min(streak + 1, 6) * 2;
      const difficultyBonus = tx.difficulty === "hard" ? 10 : tx.difficulty === "medium" ? 5 : 0;
      setScore(s => s + 10 + streakBonus + difficultyBonus);
      setStreak(s => s + 1);
      setCorrect(c => c + 1);
    } else {
      setScore(s => Math.max(0, s - 5));
      setStreak(0);
    }
    setPhase("feedback");
    timerRef.current = setTimeout(advance, 2000);
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  if (activeMiniGame !== "block_validator") return null;

  /* ── END SCREEN ── */
  if (phase === "ended") {
    const pct = Math.round((correct / total) * 100);
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/80 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">{pct >= 80 ? "⛓" : pct >= 60 ? "🔗" : "📖"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Block Validator — Complete</div>
            <div className="text-3xl font-black text-white mb-1">{correct} / {total} correct</div>
            <div className="text-zinc-500 text-sm mb-6">Score: {score} pts · {pct}% accuracy</div>
            <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl px-6 py-4 mb-4 grid grid-cols-3 gap-3">
              <div>
                <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest">web3</div>
                <div className="text-xl font-black text-violet-300">+{Math.round(xp * 0.6)}</div>
              </div>
              <div>
                <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest">coding</div>
                <div className="text-xl font-black text-violet-300">+{Math.round(xp * 0.25)}</div>
              </div>
              <div>
                <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest">learn</div>
                <div className="text-xl font-black text-violet-300">+{Math.round(xp * 0.15)}</div>
              </div>
            </div>
            {moneyEarned > 0 && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-6 py-3 mb-4 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase tracking-widest mb-1">Reward</div>
                <div className="text-2xl font-black text-emerald-400">+${moneyEarned}</div>
              </div>
            )}
            {locationBonus > 1 && (
              <div className="text-[10px] text-amber-400/70 mb-4">{((locationBonus - 1) * 100).toFixed(0)}% location bonus applied</div>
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
  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/80 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">⛓ Block Validator</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Deep Focus</span>
          </div>
          <div className="flex items-center gap-4">
            {streak > 0 && (
              <div className="flex items-center gap-1 text-orange-400 font-black text-sm">
                <Flame size={14} /> {streak}
              </div>
            )}
            <span className={`text-[10px] font-black ${DIFFICULTY_COLOR[tx.difficulty]}`}>
              {DIFFICULTY_LABEL[tx.difficulty]}
            </span>
            <div className="text-zinc-500 text-[11px] font-bold">{idx + 1} / {total}</div>
            <div className="text-white font-black text-sm">{score} pts</div>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black ml-1">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-white/[0.04] shrink-0">
          <div className="h-full bg-violet-500 transition-all duration-300" style={{ width: `${(idx / total) * 100}%` }} />
        </div>

        {/* TX card */}
        <div className="flex-1 flex flex-col justify-center px-8 py-4 relative overflow-hidden">

          {/* Result overlay */}
          {phase === "feedback" && (
            <div className={`absolute inset-0 flex flex-col items-center justify-center z-10 ${lastOk ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
              <div className="text-5xl mb-3">{lastOk ? "✅" : "❌"}</div>
              <div className={`text-lg font-black ${lastOk ? "text-emerald-400" : "text-red-400"}`}>
                {lastOk
                  ? `+${10 + Math.min(streak, 6) * 2 + (tx.difficulty === "hard" ? 10 : tx.difficulty === "medium" ? 5 : 0)} pts${streak >= 2 ? ` 🔥 x${streak}` : ""}`
                  : "-5 pts"}
              </div>
              <div className="text-white font-bold text-base mt-2">
                {tx.verdict === "approve" ? "✅ APPROVE" : "❌ REJECT"}
              </div>
              <div className="text-zinc-400 text-sm mt-2 text-center max-w-md px-4">
                {tx.explanation}
              </div>
            </div>
          )}

          {/* Transaction block */}
          <div
            key={animKey}
            className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-6 max-w-2xl w-full mx-auto font-mono"
            style={{ animation: "slideInRight 0.25s ease-out" }}
          >
            {/* Hash */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/[0.06]">
              <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Transaction</span>
              <span className="text-zinc-500 text-[11px]">{tx.hash}...</span>
            </div>

            {/* Fields */}
            <div className="flex flex-col gap-2">
              {tx.fields.map(field => (
                <div key={field.key} className="flex items-start gap-3">
                  <span className="text-zinc-600 text-[11px] font-black w-16 shrink-0 pt-0.5">{field.key}</span>
                  <div className="flex-1">
                    <span className={`text-[13px] font-bold ${field.flag ? "text-red-400" : "text-zinc-200"}`}>
                      {field.value}
                    </span>
                    {field.flag && showFlags && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-red-400 text-[10px]">⚠</span>
                        <span className="text-red-400/80 text-[10px] font-bold">{field.flag}</span>
                      </div>
                    )}
                    {field.flag && !showFlags && (
                      <div className="text-zinc-700 text-[9px] mt-0.5 font-bold">
                        [Lv.2 Web3 skill to reveal flags]
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Verdict buttons */}
        <div className="px-8 pb-5 shrink-0">
          <div className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] text-center mb-3">
            Is this transaction valid?
          </div>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => choose("approve")}
              disabled={phase !== "playing"}
              className="flex items-center gap-2.5 px-8 py-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/15 hover:border-emerald-500/40 text-emerald-400 font-black text-base transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:-translate-y-0.5 active:scale-95 cursor-pointer"
            >
              <CheckCircle size={18} /> ✓ APPROVE
            </button>
            <button
              onClick={() => choose("reject")}
              disabled={phase !== "playing"}
              className="flex items-center gap-2.5 px-8 py-4 rounded-2xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/15 hover:border-red-500/40 text-red-400 font-black text-base transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:-translate-y-0.5 active:scale-95 cursor-pointer"
            >
              <XCircle size={18} /> ✗ REJECT
            </button>
          </div>
          {web3Level < 2 && (
            <div className="flex items-center justify-center gap-1.5 mt-3 text-[10px] text-zinc-700">
              <Zap size={10} className="text-amber-600" />
              Reach <span className="text-amber-600 font-black">Web3 Fundamentals Lv.2</span> to reveal red flags
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(40px); opacity: 0; }
          to   { transform: translateX(0);   opacity: 1; }
        }
      `}</style>
    </div>
  );
}
