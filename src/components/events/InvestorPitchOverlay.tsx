"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useProjectEventStore } from "@/store/projectEventStore";
import { useProjectStore } from "@/store/projectStore";
import { usePlayerStore } from "@/store/playerStore";
import { useCompanyStore } from "@/store/companyStore";
import { getSkillGateCapabilities } from "@/data/skill-gates";
import { X, TrendingUp, CheckCircle2, XCircle, Zap, ShieldAlert, AlertTriangle, Wifi } from "lucide-react";

// ─── Pitch phrases by difficulty ─────────────────────────────────────────────
const PHRASES_EASY = [
  "We solve a real problem",
  "Strong team, clear vision",
  "Growing user base",
  "Revenue is increasing",
  "We have real traction",
  "Our users love the product",
  "Market demand is strong",
  "We scale efficiently",
];
const PHRASES_MEDIUM = [
  "Monthly recurring revenue growing fast",
  "Product market fit achieved with active users",
  "Targeting a ten billion dollar market",
  "Our team has years of domain expertise",
  "Customer acquisition cost is improving",
  "We have signed contracts from enterprise clients",
];
const PHRASES_HARD = [
  "Network effects create a defensible competitive advantage",
  "Decentralized protocol enables trustless transactions",
  "B2B2C distribution through strategic enterprise partnerships",
  "Unit economics show a three times lifetime value to acquisition ratio",
  "Our proprietary approach outperforms incumbents significantly",
  "Regulatory tailwinds are accelerating adoption in our target market",
];

const STICKER_FILTER =
  "drop-shadow(2px 0 0 white) drop-shadow(-2px 0 0 white) drop-shadow(0 2px 0 white) drop-shadow(0 -2px 0 white) drop-shadow(0 15px 25px rgba(0,0,0,0.6))";

function getPhrases(skill: number): string[] {
  if (skill < 30) return PHRASES_EASY;
  if (skill < 65) return [...PHRASES_EASY, ...PHRASES_MEDIUM];
  return [...PHRASES_MEDIUM, ...PHRASES_HARD];
}

function getGameParams(skill: number) {
  const timePerPhrase = Math.round(5 + (skill / 100) * 10); // 5–15 seconds
  const phraseCount = 10 - Math.floor(skill / 14);           // 3–10 phrases
  return { timePerPhrase, phraseCount: Math.max(3, phraseCount) };
}

// ─── Typing phrase display ────────────────────────────────────────────────────
function PhraseDisplay({ phrase, typed }: { phrase: string; typed: string }) {
  return (
    <div className="text-3xl font-black tracking-wide leading-relaxed font-mono text-center select-none">
      {phrase.split("").map((char, i) => {
        if (i < typed.length) {
          const correct = typed[i].toLowerCase() === char.toLowerCase();
          return <span key={i} className={correct ? "text-emerald-400" : "text-red-400 bg-red-500/20"}>{char}</span>;
        }
        if (i === typed.length) {
          return <span key={i} className="text-white border-b-2 border-white animate-pulse">{char}</span>;
        }
        return <span key={i} className="text-zinc-600">{char}</span>;
      })}
    </div>
  );
}

// ─── Pitch mini-game ──────────────────────────────────────────────────────────
interface PitchGameProps {
  pitchSkill: number;
  onComplete: (accuracy: number) => void;
}

function PitchGame({ pitchSkill, onComplete }: PitchGameProps) {
  const { timePerPhrase, phraseCount } = getGameParams(pitchSkill);
  const pool = getPhrases(pitchSkill);

  const [phrases] = useState<string[]>(() => {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, phraseCount);
  });

  const [current, setCurrent] = useState(0);
  const [typed, setTyped] = useState("");
  const [timeLeft, setTimeLeft] = useState(timePerPhrase);
  const [results, setResults] = useState<boolean[]>([]);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const advance = useCallback((success: boolean) => {
    const newResults = [...results, success];
    setResults(newResults);
    const next = current + 1;
    if (next >= phrases.length) {
      setDone(true);
      const acc = Math.round((newResults.filter(Boolean).length / newResults.length) * 100);
      setTimeout(() => onComplete(acc), 800);
    } else {
      setCurrent(next);
      setTyped("");
      setTimeLeft(timePerPhrase);
    }
  }, [current, phrases.length, results, timePerPhrase, onComplete]);

  // Timer
  useEffect(() => {
    if (done) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { advance(false); return timePerPhrase; }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [done, advance, timePerPhrase, current]);

  // Auto-advance on phrase complete
  useEffect(() => {
    if (!done && phrases[current] && typed.toLowerCase() === phrases[current].toLowerCase()) {
      if (timerRef.current) clearInterval(timerRef.current);
      advance(true);
    }
  }, [typed, current, phrases, done, advance]);

  // Focus input
  useEffect(() => { inputRef.current?.focus(); }, [current]);

  if (done) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="text-4xl animate-bounce">⏳</div>
        <div className="text-white font-black text-lg">Calculating result...</div>
      </div>
    );
  }

  const phrase = phrases[current];
  const timerPct = (timeLeft / timePerPhrase) * 100;

  return (
    <div className="flex flex-col gap-6">
      {/* Progress */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {phrases.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full transition-all ${
              i < results.length
                ? results[i] ? "bg-emerald-400" : "bg-red-400"
                : i === current ? "bg-white scale-125" : "bg-white/20"
            }`} />
          ))}
        </div>
        <div className={`text-sm font-black tabular-nums ${timeLeft <= 3 ? "text-red-400 animate-pulse" : "text-zinc-400"}`}>
          {timeLeft}s
        </div>
      </div>

      {/* Timer bar */}
      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${timerPct > 50 ? "bg-emerald-500" : timerPct > 25 ? "bg-yellow-500" : "bg-red-500"}`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* Phrase to type */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-8 min-h-[100px] flex items-center justify-center">
        <PhraseDisplay phrase={phrase} typed={typed} />
      </div>

      {/* Skill bonus hint */}
      <div className="text-center text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
        Phrase {current + 1} of {phrases.length} · Pitch Skill: {pitchSkill.toFixed(0)}
      </div>

      {/* Hidden input to capture typing */}
      <input
        ref={inputRef}
        value={typed}
        onChange={e => setTyped(e.target.value)}
        className="w-full bg-black/60 border border-white/20 rounded-xl px-5 py-3 text-white text-lg font-bold focus:outline-none focus:border-yellow-500 transition-colors"
        placeholder="Type the phrase above..."
        autoComplete="off"
        spellCheck={false}
      />
    </div>
  );
}

// ─── Main overlay ─────────────────────────────────────────────────────────────
export default function InvestorPitchOverlay() {
  const { queue, dismissCurrent } = useProjectEventStore();
  const { activeProjects } = useProjectStore();
  const { skills, identity, modifyMoney, updateStats, gainSkillXp, day } = usePlayerStore();
  const { ipoAvailable, valuation, triggerExit } = useCompanyStore();

  const event = queue[0] ?? null;

  const [investorPhase, setInvestorPhase] = useState<"dialog" | "pitching" | "result">("dialog");
  const [pitchAccuracy, setPitchAccuracy] = useState(0);
  const [investorErr, setInvestorErr] = useState(false);
  const [partnerErr, setPartnerErr] = useState(false);

  // Reset phase when a new event appears
  useEffect(() => {
    setInvestorPhase("dialog");
    setPitchAccuracy(0);
    setInvestorErr(false);
    setPartnerErr(false);
  }, [event?.id]);

  if (!event) return null;

  // ── Calculate pitch skill ──────────────────────────────────────────────────
  const pitchSkill = Math.min(100,
    (skills.sk_public_speaking?.level  ?? 0) * 0.35 +
    (skills.sk_fundraising?.level      ?? 0) * 0.30 +
    (skills.sk_communication?.level    ?? 0) * 0.20 +
    (skills.sk_entrepreneurship?.level ?? 0) * 0.10 +
    (skills.sk_negotiation?.level      ?? 0) * 0.05
  );

  const project = activeProjects.find(p => p.id === event.projectId);
  const playerName = identity.name || "Player";

  // ── INCIDENT ALERT ────────────────────────────────────────────────────────
  if (event.type === "incident" && event.incident) {
    const inc = event.incident;
    const playerEnergy = usePlayerStore.getState().stats.energy;
    const canFix = playerEnergy >= inc.energyCost;

    const SEVERITY_STYLES = {
      high:   { bg: "from-red-950/95 to-red-900/95",   border: "border-red-500/60",   accent: "text-red-400",   badge: "bg-red-500/20 text-red-300 border-red-500/40",   icon: <ShieldAlert size={28} className="text-red-400" /> },
      medium: { bg: "from-orange-950/95 to-orange-900/95", border: "border-orange-500/60", accent: "text-orange-400", badge: "bg-orange-500/20 text-orange-300 border-orange-500/40", icon: <AlertTriangle size={28} className="text-orange-400" /> },
      low:    { bg: "from-yellow-950/95 to-zinc-900/95", border: "border-yellow-500/60", accent: "text-yellow-400", badge: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40", icon: <Wifi size={28} className="text-yellow-400" /> },
    };
    const sty = SEVERITY_STYLES[inc.severity];

    const INCIDENT_LABELS: Record<string, string> = {
      user_complaint: "User Complaint",
      cyber_attack: "Cyber Attack",
      server_outage: "Server Outage",
      data_leak: "Data Breach",
      bad_review: "Reputation Crisis",
    };

    const PENALTIES: Record<string, string> = {
      high:   "−25 Health, −80 Users, −5 Reputation",
      medium: "−12 Health, −25 Users",
      low:    "−5 Health, −8 Users",
    };

    const handleFix = () => {
      if (!canFix) return;
      usePlayerStore.getState().modifyEnergy(-inc.energyCost);
      useProjectStore.getState().resolveIncident(event.projectId, inc.id);
      gainSkillXp("sk_problem_solving", Math.round(inc.energyCost * 0.3));
      gainSkillXp("sk_leadership", Math.round(inc.energyCost * 0.1));
      dismissCurrent();
    };

    const handleIgnore = () => {
      dismissCurrent(); // incident stays on project, penalties apply when deadline hits
    };

    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center pointer-events-auto">
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={handleIgnore} />
        <div className={`relative bg-gradient-to-b ${sty.bg} border-2 ${sty.border} rounded-3xl p-8 max-w-md w-full mx-4 shadow-[0_0_80px_rgba(0,0,0,0.9)]`}
          style={{ animation: "incidentShake 0.4s ease-out" }}>
          {/* Header */}
          <div className="flex items-start gap-4 mb-6">
            <div className={`p-3 rounded-2xl bg-white/5 border ${sty.border}`}>
              {sty.icon}
            </div>
            <div className="flex-1">
              <div className={`text-[10px] font-black uppercase tracking-widest mb-1 ${sty.accent}`}>
                {INCIDENT_LABELS[inc.type] ?? inc.type} · {event.projectName}
              </div>
              <div className="text-white text-xl font-black leading-tight">{inc.title}</div>
            </div>
            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg border ${sty.badge}`}>
              {inc.severity === "high" ? "🔴 CRITICAL" : inc.severity === "medium" ? "🟡 WARNING" : "🔵 NOTICE"}
            </span>
          </div>

          <p className="text-zinc-300 text-sm leading-relaxed mb-5">{inc.description}</p>

          {/* Time pressure */}
          <div className="bg-black/40 border border-white/10 rounded-xl p-3 mb-5 flex items-center justify-between">
            <div>
              <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-0.5">If ignored, penalty:</div>
              <div className={`text-sm font-bold ${sty.accent}`}>{PENALTIES[inc.severity]}</div>
            </div>
            <div className="text-right">
              <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-0.5">Deadline</div>
              <div className={`text-lg font-black ${inc.severity === "high" ? "text-red-400 animate-pulse" : "text-zinc-300"}`}>
                {inc.maxDays} day{inc.maxDays !== 1 ? "s" : ""}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2">
            <button
              onClick={handleFix}
              disabled={!canFix}
              className={`w-full rounded-2xl px-6 py-4 font-black text-sm uppercase tracking-widest transition-all ${
                canFix
                  ? `bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-900/50 hover:-translate-y-0.5`
                  : "bg-white/5 text-zinc-600 cursor-not-allowed border border-white/10"
              }`}
            >
              {canFix ? `Fix Now (−${inc.energyCost} Energy)` : `Not Enough Energy (need ${inc.energyCost})`}
            </button>
            <button
              onClick={handleIgnore}
              className="w-full rounded-2xl px-6 py-3 font-bold text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Ignore for now — I'll deal with it later
            </button>
          </div>
        </div>
        <style>{`
          @keyframes incidentShake {
            0%   { transform: scale(0.9) translateY(20px); opacity: 0; }
            60%  { transform: scale(1.02) translateY(-4px); opacity: 1; }
            100% { transform: scale(1) translateY(0); opacity: 1; }
          }
        `}</style>
      </div>
    );
  }

  // ── VIRAL NOTIFICATION ────────────────────────────────────────────────────
  if (event.type === "viral") {
    const handleViralDismiss = () => {
      // Apply viral effects to project
      if (project) {
        // Handled passively — just rep/users bump applied via store action would require
        // accessing projectStore directly. We'll just show the notification.
      }
      gainSkillXp("sk_personal_branding", 3);
      gainSkillXp("sk_social_media", 2);
      dismissCurrent();
    };

    return (
      <div className="fixed inset-0 z-[80] pointer-events-none">
        {/* Subtle dark tint */}
        <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={handleViralDismiss} />

        {/* Partner NPC */}
        <img
          src={partnerErr ? "/images/Default Character/Default character.svg" : "/images/Default Character/npc_partner.svg"}
          alt="Partner"
          onError={() => setPartnerErr(true)}
          className="absolute object-contain object-bottom pointer-events-none"
          style={{
            bottom: "-10%",
            right: "5%",
            height: "90%",
            filter: STICKER_FILTER,
            animation: "slideInRight 0.4s ease-out",
          }}
          draggable={false}
        />

        {/* Notification bubble */}
        <div
          className="absolute pointer-events-auto cursor-pointer"
          style={{ bottom: "20%", right: "28%", maxWidth: 440 }}
          onClick={handleViralDismiss}
        >
          <div
            className="rounded-[32px] px-8 py-6 border-4 border-[#e5dec9] shadow-[0_12px_48px_rgba(0,0,0,0.5)]"
            style={{ background: "#f0ead8" }}
          >
            <div className="text-[11px] font-black text-zinc-500 uppercase tracking-widest mb-2">
              Your Partner
            </div>
            <p className="text-[#18180f] text-xl font-bold leading-relaxed">
              {playerName}! Did you see this? <span className="font-black text-orange-600">{event.projectName}</span> is going viral! 🔥🔥🔥
            </p>
            <p className="text-[#18180f]/70 text-sm mt-2">
              Everyone is talking about it. This is your moment!
            </p>
            <div className="mt-4 flex items-center justify-between">
              <div className="flex gap-2">
                <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-1 rounded-lg">+Personal Brand XP</span>
                <span className="text-[10px] font-black text-blue-700 bg-blue-100 px-2 py-1 rounded-lg">+Social XP</span>
              </div>
              <span className="text-[10px] text-zinc-500 font-bold">tap to dismiss</span>
            </div>
          </div>
          {/* Tail */}
          <div className="absolute bottom-[-12px] right-[40px] w-0 h-0"
            style={{ borderLeft: "14px solid transparent", borderRight: "14px solid transparent", borderTop: "14px solid #e5dec9" }} />
        </div>

        <style>{`
          @keyframes slideInRight { from { transform: translateX(120%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        `}</style>
      </div>
    );
  }

  // ── INVESTOR OFFER ────────────────────────────────────────────────────────
  const potentialAmount = event.potentialAmount ?? 10000;
  const investorName = "Alex Chen"; // Can be randomized later from NPC pool

  const handleDecline = () => {
    // Consequence: slight reputation hit (word gets out)
    updateStats({ reputation: Math.max(0, (usePlayerStore.getState().stats.reputation) - 1) });
    gainSkillXp("sk_negotiation", 1);
    dismissCurrent();
  };

  const handleAccept = () => {
    setInvestorPhase("pitching");
  };

  const handlePitchComplete = (rawAccuracy: number) => {
    // Apply skill gate pitch bonus (capped at 100%)
    const gates = getSkillGateCapabilities(usePlayerStore.getState().skills);
    const accuracy = Math.min(100, rawAccuracy + gates.pitchAccuracyBonus);
    setPitchAccuracy(accuracy);
    setInvestorPhase("result");

    // Apply results based on accuracy
    gainSkillXp("sk_public_speaking",  Math.round(accuracy * 0.15));
    gainSkillXp("sk_fundraising",      Math.round(accuracy * 0.10));
    gainSkillXp("sk_communication",    Math.round(accuracy * 0.08));
    gainSkillXp("sk_entrepreneurship", Math.round(accuracy * 0.05));
    gainSkillXp("sk_negotiation",      Math.round(accuracy * 0.04));

    if (accuracy >= 80) {
      modifyMoney(Math.round(potentialAmount * 1.2));
      updateStats({ reputation: Math.min(100, usePlayerStore.getState().stats.reputation + 5) });
      // If this was an IPO pitch, trigger win condition
      if (ipoAvailable) {
        triggerExit(valuation, day);
      }
    } else if (accuracy >= 60) {
      modifyMoney(potentialAmount);
      updateStats({ reputation: Math.min(100, usePlayerStore.getState().stats.reputation + 3) });
    } else if (accuracy >= 40) {
      modifyMoney(Math.round(potentialAmount * 0.5));
      updateStats({ reputation: Math.min(100, usePlayerStore.getState().stats.reputation + 1) });
    } else if (accuracy >= 20) {
      modifyMoney(Math.round(potentialAmount * 0.25));
      updateStats({ reputation: Math.max(0, usePlayerStore.getState().stats.reputation - 1) });
    } else {
      // Failed pitch — reputation hit
      updateStats({ reputation: Math.max(0, usePlayerStore.getState().stats.reputation - 2) });
    }
  };

  const handleResultClose = () => dismissCurrent();

  // Result screen
  if (investorPhase === "result") {
    const funded = pitchAccuracy >= 20;
    const fundedAmount =
      pitchAccuracy >= 80 ? Math.round(potentialAmount * 1.2) :
      pitchAccuracy >= 60 ? potentialAmount :
      pitchAccuracy >= 40 ? Math.round(potentialAmount * 0.5) :
      pitchAccuracy >= 20 ? Math.round(potentialAmount * 0.25) : 0;

    const emoji = pitchAccuracy >= 80 ? "🚀" : pitchAccuracy >= 60 ? "🤝" : pitchAccuracy >= 40 ? "📋" : pitchAccuracy >= 20 ? "😬" : "😰";
    const title = pitchAccuracy >= 80 ? "Crushing It!" : pitchAccuracy >= 60 ? "Deal Closed" : pitchAccuracy >= 40 ? "Partial Deal" : pitchAccuracy >= 20 ? "Small Win" : "Pitch Failed";
    const subtitle = pitchAccuracy >= 80
      ? `${investorName} loved your pitch. Full investment + 20% bonus!`
      : pitchAccuracy >= 60 ? `${investorName} is confident. Full investment secured.`
      : pitchAccuracy >= 40 ? `${investorName} is cautious but willing to invest partially.`
      : pitchAccuracy >= 20 ? `${investorName} needs convincing. Small initial cheque.`
      : `${investorName} passed. Work on your pitch skills and try again.`;

    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm pointer-events-auto">
        <div className="bg-[#0a0a0a] border border-white/15 rounded-3xl p-10 max-w-md w-full mx-4 text-center shadow-[0_0_60px_rgba(0,0,0,0.8)]">
          <div className="text-5xl mb-4">{emoji}</div>
          <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-1">Pitch Result</div>
          <div className="text-2xl font-black text-white mb-2">{title}</div>
          <div className="text-zinc-400 text-sm mb-6">{subtitle}</div>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1">Accuracy</div>
              <div className={`text-2xl font-black ${pitchAccuracy >= 60 ? "text-emerald-400" : pitchAccuracy >= 30 ? "text-yellow-400" : "text-red-400"}`}>
                {pitchAccuracy}%
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1">Funding</div>
              <div className={`text-2xl font-black ${funded ? "text-emerald-400" : "text-zinc-600"}`}>
                {funded ? `+$${fundedAmount.toLocaleString()}` : "—"}
              </div>
            </div>
          </div>

          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 mb-6 text-left">
            <div className="text-[9px] text-yellow-500 font-black uppercase tracking-widest mb-1.5">Skills Gained</div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "Public Speaking", xp: Math.round(pitchAccuracy * 0.15) },
                { label: "Fundraising", xp: Math.round(pitchAccuracy * 0.10) },
                { label: "Communication", xp: Math.round(pitchAccuracy * 0.08) },
              ].map(s => (
                <span key={s.label} className="text-[9px] font-black text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 rounded-lg">
                  {s.label} +{s.xp}xp
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={handleResultClose}
            className="w-full bg-white text-black font-black py-3 rounded-xl hover:bg-zinc-100 transition-all text-sm tracking-widest uppercase"
          >
            Continue →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] pointer-events-none overflow-hidden"
      style={{ backgroundImage: "url('/images/Background/conference hall.png')", backgroundSize: "cover", backgroundPosition: "center" }}
    >
      <div className="absolute inset-0 bg-black/60" />

      {/* Investor NPC */}
      <img
        src={investorErr ? "/images/Default Character/Default character.svg" : "/images/NPC Investor/Investor 1.svg"}
        alt={investorName}
        onError={() => setInvestorErr(true)}
        className="absolute object-contain object-bottom pointer-events-none z-0"
        style={{
          bottom: "-55%",
          left: "62%",
          height: "140%",
          filter: STICKER_FILTER,
          transition: "opacity 0.35s, transform 0.35s",
          opacity: investorPhase === "pitching" ? 0.3 : 1,
          transform: investorPhase === "pitching" ? "translateX(-50%) scale(0.9)" : "translateX(-50%)",
        }}
        draggable={false}
      />

      {/* Player character */}
      {investorPhase === "dialog" && (
        <img
          src="/images/Default Character/Default character.svg"
          alt={playerName}
          className="absolute object-contain object-bottom pointer-events-none z-0"
          style={{
            bottom: "-55%",
            left: "38%",
            height: "140%",
            filter: STICKER_FILTER,
            transform: "translateX(-50%) scaleX(-1)",
            transition: "opacity 0.35s, transform 0.35s",
          }}
          draggable={false}
        />
      )}

      {/* ── DIALOG PHASE ── */}
      {investorPhase === "dialog" && (
        <div
          className="absolute pointer-events-auto z-10 flex justify-center"
          style={{ bottom: 80, left: 140, right: 370 }}
        >
          <div className="w-full max-w-[850px]">
            {/* Investor name chip */}
            <div className="mb-2 flex justify-end mr-1">
              <span className="bg-yellow-500/20 backdrop-blur-sm text-yellow-300 text-[12px] font-black px-3.5 py-1 rounded-full tracking-wide border border-yellow-500/30">
                {investorName} · Angel Investor
              </span>
            </div>
            <div
              className="rounded-[40px] px-10 py-8 border-4 border-[#e5dec9] shadow-[0_12px_48px_rgba(0,0,0,0.5)]"
              style={{ background: "#f0ead8" }}
            >
              <p className="text-[#18180f] text-[20px] leading-relaxed font-bold">
                Hello, {playerName}. I've been following <strong>{event.projectName}</strong>. We see real potential here.
                We're prepared to offer up to{" "}
                <strong className="text-emerald-700">${potentialAmount.toLocaleString()}</strong>{" "}
                in exchange for equity — but first, I'd like to hear your pitch.
              </p>
              <p className="text-[#18180f]/60 text-sm mt-3 italic">
                Skill matters. Your pitch skill level affects how easy the pitch game will be.{" "}
                <span className="font-black">Current pitch skill: {pitchSkill.toFixed(0)}/100</span>
              </p>

              {/* Choices */}
              <div className="flex flex-col gap-2 mt-6">
                <button
                  onClick={handleAccept}
                  className="w-full text-left rounded-[20px] px-6 py-4 border-2 border-transparent hover:border-emerald-400/60 shadow-md transition-all hover:-translate-y-0.5 active:translate-y-0 group"
                  style={{ background: "#f0ead8" }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[#18180f] font-bold text-base">Yes, let's pitch! I'm ready.</div>
                      <div className="flex gap-2 mt-1">
                        <span className="text-[10px] font-bold text-emerald-700">+Funding if pitch succeeds</span>
                        <span className="text-[10px] font-bold text-blue-700">+Skill XP always</span>
                      </div>
                    </div>
                    <Zap size={18} className="text-emerald-600 group-hover:scale-110 transition-transform" />
                  </div>
                </button>
                <button
                  onClick={handleDecline}
                  className="w-full text-left rounded-[20px] px-6 py-4 border-2 border-transparent hover:border-red-400/40 shadow-md transition-all hover:-translate-y-0.5 active:translate-y-0 group"
                  style={{ background: "#f0ead8" }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[#18180f] font-bold text-base">Not right now. Thanks.</div>
                      <div className="text-[10px] font-bold text-red-700 mt-1">−1 Reputation (missed opportunity)</div>
                    </div>
                    <XCircle size={18} className="text-red-400 group-hover:scale-110 transition-transform" />
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── PITCHING PHASE ── */}
      {investorPhase === "pitching" && (
        <div
          className="absolute pointer-events-auto z-10 flex justify-center"
          style={{ bottom: 60, left: 80, right: 80, top: 80 }}
        >
          <div className="w-full max-w-[800px] flex flex-col">
            {/* Header */}
            <div className="text-center mb-6">
              <div className="text-[10px] text-yellow-400 font-black uppercase tracking-widest mb-1">
                Investor Pitch — {event.projectName}
              </div>
              <div className="text-white font-black text-xl">Type each phrase as fast as you can!</div>
              <div className="text-zinc-500 text-xs mt-1">
                Higher pitch skill = more time per phrase + fewer phrases needed
              </div>
            </div>
            <div className="bg-black/70 backdrop-blur-xl border border-white/10 rounded-3xl p-8 flex-1">
              <PitchGame pitchSkill={pitchSkill} onComplete={handlePitchComplete} />
            </div>
          </div>
        </div>
      )}

      {/* Close button for dialog phase only */}
      {investorPhase === "dialog" && (
        <button
          onClick={handleDecline}
          className="absolute top-6 right-6 z-20 pointer-events-auto bg-white/10 hover:bg-white/20 border border-white/20 text-white p-2 rounded-full transition-all"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}
