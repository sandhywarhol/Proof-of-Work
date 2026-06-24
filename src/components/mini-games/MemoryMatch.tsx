"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

/* ── Pairs data: NPC name ↔ role ── */
interface Pair { pairId: number; name: string; role: string; emoji: string; }

const PAIRS: Pair[] = [
  { pairId: 0, name: "Alex Morgan",   role: "Head of Product",      emoji: "💼" },
  { pairId: 1, name: "Rina Santoso",  role: "UI/UX Designer",       emoji: "🎨" },
  { pairId: 2, name: "Dimas Pratama", role: "Sr. Backend Engineer",  emoji: "⚙️" },
  { pairId: 3, name: "David Kim",     role: "Old College Friend",    emoji: "🤝" },
  { pairId: 4, name: "Sarah Johnson", role: "Community Manager",     emoji: "📣" },
  { pairId: 5, name: "Evelyn Reed",   role: "Venture Capitalist",    emoji: "💰" },
  { pairId: 6, name: "Marcus Chen",   role: "Senior Developer",      emoji: "🖥️" },
  { pairId: 7, name: "The Oracle",    role: "Industry Pioneer",      emoji: "🔮" },
];

interface Card {
  uid: number;       // unique id 0-15
  pairId: number;
  content: string;
  subtext: string;   // emoji or role hint
  type: "name" | "role";
}

const LOCATION_BONUS: Record<string, number> = {
  loc_home: 1.0,   loc_bed: 1.0,
  loc_workspace: 1.0, loc_coworking: 1.1,
  loc_cafe: 1.2,   loc_food_street: 1.15,
  loc_web3_hub: 1.1, loc_crypto_exchange: 1.0,
  loc_gym: 1.0,    loc_market: 1.05,
  loc_park: 1.15,  loc_game_center: 1.25,
};

const SESSION_TIME = 180; // 3 minutes

type GamePhase = "playing" | "checking" | "ended";

function buildCards(): Card[] {
  const cards: Card[] = [];
  PAIRS.forEach(p => {
    cards.push({ uid: p.pairId * 2,     pairId: p.pairId, content: p.name, subtext: p.emoji, type: "name" });
    cards.push({ uid: p.pairId * 2 + 1, pairId: p.pairId, content: p.role, subtext: p.emoji, type: "role" });
  });
  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export default function MemoryMatch() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyEnergy, stats, updateStats } = usePlayerStore();
  const { currentLocationId } = useLocationStore();

  const [cards,    setCards]    = useState<Card[]>([]);
  const [revealed, setRevealed] = useState<number[]>([]);  // uids currently face-up (max 2)
  const [matched,  setMatched]  = useState<Set<number>>(new Set()); // matched pairIds
  const [phase,    setPhase]    = useState<GamePhase>("playing");
  const [moves,    setMoves]    = useState(0);
  const [timeLeft, setTimeLeft] = useState(SESSION_TIME);
  const [score,    setScore]    = useState(0);
  const [xp,       setXp]       = useState(0);
  const [lastMatch, setLastMatch] = useState<number | null>(null); // pairId for glow effect

  const checkTimer = useRef<NodeJS.Timeout | null>(null);
  const locationBonus = LOCATION_BONUS[currentLocationId] ?? 1.0;
  const totalPairs = PAIRS.length;

  /* ── Init ── */
  useEffect(() => {
    if (activeMiniGame === "memory_match") {
      setCards(buildCards());
      setRevealed([]);
      setMatched(new Set());
      setPhase("playing");
      setMoves(0);
      setTimeLeft(SESSION_TIME);
      setScore(0);
    }
  }, [activeMiniGame]);

  /* ── Countdown ── */
  useEffect(() => {
    if (phase !== "playing") return;
    if (timeLeft <= 0) { endGame(); return; }
    const t = setTimeout(() => setTimeLeft(tl => tl - 1), 1000);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  /* ── End game ── */
  const endGame = useCallback(() => {
    setPhase("ended");
    const matchedCount = matched.size;
    const timeBonus    = Math.max(0, Math.floor(timeLeft / 10));
    const accuracyBonus = moves > 0 ? Math.round((matchedCount / moves) * 40) : 0;
    const total_xp = Math.round((score + timeBonus * 2 + accuracyBonus) * locationBonus);
    setXp(total_xp);
    gainSkillXp("sk_communication",      Math.round(total_xp * 0.6));
    gainSkillXp("sk_community_building", Math.round(total_xp * 0.4));
    updateStats({
      happiness: Math.min(100, stats.happiness + 5),
      stress: Math.max(0, stats.stress - 5),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matched.size, moves, score, timeLeft, locationBonus, stats]);

  useEffect(() => {
    if (activeMiniGame === 'memory_match') modifyEnergy(-5);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  /* ── Flip card ── */
  const flipCard = (uid: number) => {
    if (phase !== "playing") return;
    const card = cards.find(c => c.uid === uid)!;
    if (matched.has(card.pairId)) return;
    if (revealed.includes(uid)) return;
    if (revealed.length >= 2) return;

    const newRevealed = [...revealed, uid];
    setRevealed(newRevealed);

    if (newRevealed.length === 2) {
      setPhase("checking");
      setMoves(m => m + 1);

      const [uid1, uid2] = newRevealed;
      const c1 = cards.find(c => c.uid === uid1)!;
      const c2 = cards.find(c => c.uid === uid2)!;

      if (c1.pairId === c2.pairId) {
        /* MATCH */
        const newMatched = new Set([...matched, c1.pairId]);
        setLastMatch(c1.pairId);
        checkTimer.current = setTimeout(() => {
          setMatched(newMatched);
          setRevealed([]);
          setScore(s => s + 20 + Math.max(0, Math.floor(timeLeft / 20)));
          setLastMatch(null);
          setPhase("playing");
          if (newMatched.size >= totalPairs) endGame();
        }, 700);
      } else {
        /* NO MATCH */
        checkTimer.current = setTimeout(() => {
          setRevealed([]);
          setScore(s => Math.max(0, s - 2));
          setPhase("playing");
        }, 1100);
      }
    }
  };

  useEffect(() => () => { if (checkTimer.current) clearTimeout(checkTimer.current); }, []);

  if (activeMiniGame !== "memory_match") return null;

  const matchedCount = matched.size;
  const fmtTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  /* ── END SCREEN ── */
  if (phase === "ended") {
    const pct = Math.round((matchedCount / totalPairs) * 100);
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/85 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">{pct >= 87 ? "🏆" : pct >= 62 ? "🤝" : "📇"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Memory Match — Complete</div>
            <div className="text-3xl font-black text-white mb-1">{matchedCount} / {totalPairs} pairs</div>
            <div className="text-zinc-500 text-sm mb-6">Score: {score} · {moves} moves · {fmtTime(SESSION_TIME - timeLeft)}</div>
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl px-6 py-4 mb-6 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">Communication</div>
                <div className="text-2xl font-black text-rose-300">+{Math.round(xp * 0.6)}</div>
              </div>
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">Community</div>
                <div className="text-2xl font-black text-rose-300">+{Math.round(xp * 0.4)}</div>
              </div>
            </div>
            <div className="flex gap-3 justify-center mb-3">
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-3 py-2 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase">Mood</div>
                <div className="text-base font-black text-yellow-400">+5 😊</div>
              </div>
              <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-3 py-2 text-center">
                <div className="text-[8px] text-zinc-500 font-black uppercase">Stress</div>
                <div className="text-base font-black text-purple-400">-5 😌</div>
              </div>
            </div>
            {locationBonus > 1 && (
              <div className="text-[10px] text-amber-400/70 mb-3">+{((locationBonus - 1) * 100).toFixed(0)}% location bonus</div>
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
            <span className="text-white font-black text-sm">🃏 Memory Match</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Networking</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-zinc-400 text-[11px] font-bold">
              {matchedCount}/{totalPairs} pairs
            </div>
            <div className={`text-sm font-black tabular-nums ${timeLeft < 30 ? "text-red-400 animate-pulse" : "text-white"}`}>
              ⏱ {fmtTime(timeLeft)}
            </div>
            <div className="text-zinc-500 text-[11px]">{moves} moves</div>
            <div className="text-white font-black text-sm">{score} pts</div>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-white/[0.04] shrink-0">
          <div className="h-full bg-rose-400 transition-all duration-500"
            style={{ width: `${(matchedCount / totalPairs) * 100}%` }} />
        </div>

        {/* ── Grid ── */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-4">
          <div className="text-zinc-600 text-[11px] font-bold uppercase tracking-widest mb-4">
            Match each person to their role
          </div>

          <div className="grid grid-cols-4 gap-2.5 w-full max-w-2xl">
            {cards.map(card => {
              const isRevealed = revealed.includes(card.uid);
              const isMatched  = matched.has(card.pairId);
              const isGlowing  = lastMatch === card.pairId;
              const isVisible  = isRevealed || isMatched;

              return (
                <div
                  key={card.uid}
                  onClick={() => !isMatched && !isRevealed && flipCard(card.uid)}
                  className={`relative h-[72px] rounded-xl cursor-pointer select-none transition-all duration-300 ${
                    isMatched
                      ? "cursor-default"
                      : isRevealed
                      ? "cursor-default"
                      : "hover:scale-[1.04] active:scale-95"
                  }`}
                  style={{ perspective: "600px" }}
                >
                  {/* Card inner — 3D flip */}
                  <div
                    className="absolute inset-0 transition-transform duration-350"
                    style={{
                      transformStyle: "preserve-3d",
                      transform: isVisible ? "rotateY(180deg)" : "rotateY(0deg)",
                    }}
                  >
                    {/* Back face (hidden / question mark) */}
                    <div
                      className="absolute inset-0 rounded-xl bg-white/[0.05] border border-white/[0.10] flex items-center justify-center"
                      style={{ backfaceVisibility: "hidden" }}
                    >
                      <span className="text-zinc-700 font-black text-2xl">?</span>
                    </div>

                    {/* Front face (revealed content) */}
                    <div
                      className={`absolute inset-0 rounded-xl border flex flex-col items-center justify-center px-1.5 py-1 text-center transition-all ${
                        isMatched
                          ? isGlowing
                            ? "bg-emerald-500/30 border-emerald-400/60 shadow-[0_0_20px_rgba(52,211,153,0.4)]"
                            : "bg-emerald-500/15 border-emerald-500/30"
                          : card.type === "name"
                          ? "bg-blue-500/15 border-blue-500/25"
                          : "bg-purple-500/15 border-purple-500/25"
                      }`}
                      style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                    >
                      <span className="text-base mb-0.5">{card.subtext}</span>
                      <span className={`text-[11px] font-bold leading-tight ${
                        isMatched ? "text-emerald-300" : card.type === "name" ? "text-blue-200" : "text-purple-200"
                      }`}>
                        {card.content}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-5 mt-5 text-[10px] font-bold">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-blue-500/30 border border-blue-500/40" />
              <span className="text-zinc-500">Person</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-purple-500/30 border border-purple-500/40" />
              <span className="text-zinc-500">Role</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-emerald-500/20 border border-emerald-500/30" />
              <span className="text-zinc-500">Matched</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
