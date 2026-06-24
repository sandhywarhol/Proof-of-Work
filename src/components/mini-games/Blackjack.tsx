"use client";

import { useCallback, useEffect, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

type Suit = "♠" | "♥" | "♦" | "♣";
type FaceValue = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";
interface Card { suit: Suit; value: FaceValue; faceDown: boolean }
type Phase = "betting" | "playing" | "dealer" | "result";
type Outcome = "blackjack" | "win" | "push" | "bust" | "lose";

const SUITS: Suit[] = ["♠", "♥", "♦", "♣"];
const VALS: FaceValue[] = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const PTS: Record<FaceValue, number> = {
  A:11, "2":2, "3":3, "4":4, "5":5, "6":6, "7":7, "8":8, "9":9, "10":10, J:10, Q:10, K:10,
};
const RED: Suit[] = ["♥", "♦"];
const BETS = [10, 25, 50, 100];

function makeDeck(): Card[] {
  const d: Card[] = SUITS.flatMap(s => VALS.map(v => ({ suit: s, value: v, faceDown: false })));
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function score(hand: Card[]): number {
  let t = 0, aces = 0;
  hand.forEach(c => { if (c.faceDown) return; t += PTS[c.value]; if (c.value === "A") aces++; });
  while (t > 21 && aces > 0) { t -= 10; aces--; }
  return t;
}

const OUTCOME_COLOR: Record<Outcome, string> = {
  blackjack: "text-amber-400", win: "text-emerald-400", push: "text-zinc-400",
  bust: "text-red-400", lose: "text-red-400",
};

function CardUI({ c }: { c: Card }) {
  const red = RED.includes(c.suit);
  return (
    <div className={`w-14 h-[84px] rounded-xl flex flex-col items-center justify-between p-1.5 select-none shrink-0 ${
      c.faceDown ? "bg-indigo-900/70 border border-indigo-600/40" : "bg-white border border-zinc-200"
    }`}>
      {c.faceDown ? (
        <span className="m-auto text-indigo-400 font-black text-xl">?</span>
      ) : (
        <>
          <span className={`text-[11px] font-black ${red ? "text-red-500" : "text-zinc-900"}`}>{c.value}</span>
          <span className={`text-2xl leading-none ${red ? "text-red-500" : "text-zinc-900"}`}>{c.suit}</span>
          <span className={`text-[11px] font-black rotate-180 ${red ? "text-red-500" : "text-zinc-900"}`}>{c.value}</span>
        </>
      )}
    </div>
  );
}

export default function Blackjack() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { stats, modifyMoney, gainSkillXp, modifyEnergy, updateStats } = usePlayerStore();
  const { currentLocationId } = useLocationStore();
  const bonus = currentLocationId === "loc_cafe" ? 1.2 : 1.0;

  const [phase,  setPhase]  = useState<Phase>("betting");
  const [deck,   setDeck]   = useState<Card[]>([]);
  const [pHand,  setPHand]  = useState<Card[]>([]);
  const [dHand,  setDHand]  = useState<Card[]>([]);
  const [bet,    setBet]    = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [sWins,  setSWins]  = useState(0);
  const [sNet,   setSNet]   = useState(0);
  const [sRounds,setSRounds]= useState(0);

  // Reset session on open + energy cost
  useEffect(() => {
    if (activeMiniGame === "blackjack") {
      setPhase("betting"); setOutcome(null);
      setPHand([]); setDHand([]); setBet(0);
      setSWins(0); setSNet(0); setSRounds(0);
      modifyEnergy(-5);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  const deal = useCallback((amount: number) => {
    if ((stats.money ?? 0) < amount) return;
    const d = makeDeck();
    const pop = () => d.pop()!;
    const p = [pop(), pop()];
    const dl = [pop(), { ...pop(), faceDown: true }];
    setDeck(d); setPHand(p); setDHand(dl); setBet(amount);
    modifyMoney(-amount);
    setSNet(n => n - amount);
    setSRounds(r => r + 1);
    if (score(p) === 21) finishRound(p, dl, d, amount, true);
    else setPhase("playing");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.money]);

  const hit = () => {
    if (phase !== "playing") return;
    const [card, ...rest] = [...deck].reverse();
    const nd = [...deck]; nd.pop();
    const np = [...pHand, card];
    setPHand(np); setDeck(nd);
    if (score(np) > 21) finishRound(np, dHand, nd, bet, false, "bust");
  };

  const stand = () => {
    if (phase !== "playing") return;
    runDealer(pHand, dHand, deck, bet);
  };

  const runDealer = (ph: Card[], dh: Card[], dk: Card[], b: number) => {
    const revealed = dh.map(c => ({ ...c, faceDown: false }));
    const newDeck = [...dk];
    let cur = [...revealed];
    while (score(cur) < 17) cur = [...cur, newDeck.pop()!];
    setDHand(cur); setDeck(newDeck); setPhase("dealer");
    setTimeout(() => {
      const ps = score(ph), ds = score(cur);
      const o: Outcome = ds > 21 ? "win" : ps > ds ? "win" : ps < ds ? "lose" : "push";
      applyOutcome(o, b);
    }, 1200);
  };

  const finishRound = (ph: Card[], dh: Card[], dk: Card[], b: number, isNatural?: boolean, forced?: Outcome) => {
    if (forced) { applyOutcome(forced, b); return; }
    const revealed = dh.map(c => ({ ...c, faceDown: false }));
    setDHand(revealed);
    const ds = score(revealed);
    const o: Outcome = isNatural && ds === 21 ? "push" : isNatural ? "blackjack" : "win";
    applyOutcome(o, b);
  };

  const applyOutcome = (o: Outcome, b: number) => {
    let pay = 0;
    if (o === "blackjack") pay = Math.floor(b * 2.5);
    else if (o === "win")  pay = b * 2;
    else if (o === "push") pay = b;
    if (pay) { modifyMoney(pay); setSNet(n => n + pay); }
    if (o !== "lose" && o !== "bust") setSWins(w => w + 1);
    const xp = Math.round((o === "blackjack" ? 20 : o === "win" ? 12 : o === "push" ? 5 : 3) * bonus);
    gainSkillXp("sk_investing", xp);
    if (o === "blackjack" || o === "win") {
      updateStats({ happiness: Math.min(100, stats.happiness + 5) });
    } else if (o === "lose" || o === "bust") {
      updateStats({ stress: Math.min(100, stats.stress + 3) });
    }
    setOutcome(o);
    setPhase("result");
  };

  const nextRound = () => {
    setPhase("betting"); setOutcome(null); setPHand([]); setDHand([]); setBet(0);
  };

  if (activeMiniGame !== "blackjack") return null;

  const pScore = score(pHand.filter(c => !c.faceDown));
  const dVisible = dHand.filter(c => !c.faceDown);

  const OUTCOME_MSG: Record<Outcome, string> = {
    blackjack: `🃏 BLACKJACK! +$${Math.floor(bet * 1.5)}`,
    win:  `✅ WIN! +$${bet}`,
    push: "🤝 PUSH — bet returned",
    bust: "💥 BUST!",
    lose: "❌ LOSE",
  };

  return (
    <div className="absolute inset-0 z-[8] pointer-events-none">
      <div className="absolute bg-black/85 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">♠️ Blackjack</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Café Table</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[10px] text-zinc-500 font-bold">W:{sWins} R:{sRounds}</span>
            <span className={`text-sm font-black ${sNet >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {sNet >= 0 ? "+" : ""}${sNet}
            </span>
            <span className="text-zinc-500 text-xs">Balance: <span className="text-white font-bold">${Math.floor(stats.money ?? 0)}</span></span>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 bg-emerald-950/40 flex flex-col items-center justify-between py-8 px-8">

          {/* Dealer */}
          <div className="text-center">
            <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-3">
              Dealer {phase !== "betting" && phase !== "playing" ? `— ${score(dHand.filter(c => !c.faceDown))}` : ""}
            </div>
            <div className="flex gap-2 min-h-[84px] items-center justify-center">
              {dHand.length ? dHand.map((c, i) => <CardUI key={i} c={c} />) : (
                <span className="text-zinc-700 text-xs">Waiting...</span>
              )}
            </div>
          </div>

          {/* Center message */}
          <div className="text-center min-h-[40px] flex items-center justify-center">
            {phase === "betting" && <span className="text-zinc-500 text-sm">Place your bet to deal</span>}
            {phase === "dealer" && <span className="text-zinc-500 text-sm animate-pulse">Dealer playing...</span>}
            {outcome && <span className={`text-2xl font-black ${OUTCOME_COLOR[outcome]}`}>{OUTCOME_MSG[outcome]}</span>}
          </div>

          {/* Player */}
          <div className="text-center">
            <div className="flex gap-2 min-h-[84px] items-center justify-center mb-3">
              {pHand.length ? pHand.map((c, i) => <CardUI key={i} c={c} />) : (
                <span className="text-zinc-700 text-xs">Your hand will appear here</span>
              )}
            </div>
            <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
              You {phase === "playing" && pHand.length > 0 ? `— ${pScore}` : ""}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="px-6 py-4 border-t border-white/[0.06] shrink-0">
          {phase === "betting" && (
            <div className="flex items-center justify-center gap-3">
              {BETS.map(a => (
                <button key={a} onClick={() => deal(a)} disabled={(stats.money ?? 0) < a}
                  className="bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-500/30 hover:border-emerald-400/60 text-emerald-300 font-black px-6 py-2.5 rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed text-sm">
                  Bet ${a}
                </button>
              ))}
            </div>
          )}
          {phase === "playing" && (
            <div className="flex items-center justify-center gap-4">
              <button onClick={hit}
                className="bg-blue-500/20 hover:bg-blue-500/40 border border-blue-500/30 hover:border-blue-400/60 text-blue-300 font-black px-10 py-3 rounded-xl transition-all text-sm">
                HIT
              </button>
              <button onClick={stand}
                className="bg-red-500/20 hover:bg-red-500/40 border border-red-500/30 hover:border-red-400/60 text-red-300 font-black px-10 py-3 rounded-xl transition-all text-sm">
                STAND
              </button>
            </div>
          )}
          {phase === "result" && (
            <div className="flex items-center justify-center gap-4">
              {(stats.money ?? 0) >= 10 ? (
                <button onClick={nextRound}
                  className="bg-emerald-500/20 hover:bg-emerald-500/40 border border-emerald-500/30 text-emerald-300 font-black px-8 py-2.5 rounded-xl transition-all text-sm">
                  Next Round →
                </button>
              ) : (
                <span className="text-red-400 text-sm font-bold">Out of chips!</span>
              )}
              <button onClick={closeMiniGame}
                className="bg-white/[0.06] hover:bg-white/10 border border-white/[0.10] text-zinc-400 font-black px-6 py-2.5 rounded-xl transition-all text-sm">
                Cash Out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
