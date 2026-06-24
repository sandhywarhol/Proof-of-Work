"use client";

import { useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { Archive, CornerUpRight, Reply, Flame, X } from "lucide-react";

/* ── Email data ── */
type Action = "reply" | "delegate" | "archive";
type Priority = "urgent" | "high" | "medium" | "low";

interface Email {
  id: string;
  from: string;
  email: string;
  role: string;
  subject: string;
  body: string;
  priority: Priority;
  correct: Action;
  explanation: string;
}

const EMAILS: Email[] = [
  {
    id: "e1", from: "Alex Morgan", email: "alex@startup.co", role: "Head of Product",
    subject: "Smart contract audit — BLOCKS launch 🔴",
    body: "Review needed before EOD. Client demo is at 9am tomorrow and deployment is on hold. This is your responsibility.",
    priority: "urgent", correct: "reply",
    explanation: "Direct blocker from your boss. Own it and respond immediately.",
  },
  {
    id: "e2", from: "Web3 Weekly", email: "newsletter@web3weekly.io", role: "Newsletter",
    subject: "🚀 This Week in Web3 — 24 stories you missed",
    body: "Top stories: Ethereum L2 fees hit new low. Solana passes 100M tx/day. DeFi TVL surpasses $80B...",
    priority: "low", correct: "archive",
    explanation: "Newsletter — no action needed. Save it for later or archive.",
  },
  {
    id: "e3", from: "Dimas Pratama", email: "dimas@startup.co", role: "Senior Backend",
    subject: "FYI: Server maintenance tonight 2–4 AM",
    body: "Heads up — taking the API server offline for DB migration. No action needed from your side.",
    priority: "low", correct: "archive",
    explanation: "FYI with no required action. Dimas has it covered.",
  },
  {
    id: "e4", from: "Rina Santoso", email: "rina@startup.co", role: "UI/UX Designer",
    subject: "Can you update the product roadmap for the client?",
    body: "Hi! A client asked for the latest roadmap. Can you update it and share it? I'm swamped with the redesign.",
    priority: "medium", correct: "delegate",
    explanation: "Roadmap updates = Product Manager's job, not yours. Delegate.",
  },
  {
    id: "e5", from: "Sarah Johnson", email: "sarah@startup.co", role: "Community Manager",
    subject: "🔴 Discord on fire — wallet connection broken on mobile",
    body: "30+ users reporting wallet fails on mobile in the last hour. Error: 'RPC timeout'. Needs urgent fix!",
    priority: "urgent", correct: "reply",
    explanation: "Production bug affecting users — requires immediate acknowledgment.",
  },
  {
    id: "e6", from: "HR Team", email: "hr@startup.co", role: "Human Resources",
    subject: "Reminder: Submit your timesheet by Friday",
    body: "Monthly timesheets are due this Friday at 5pm. Log in to HRPortal and complete your submission.",
    priority: "medium", correct: "reply",
    explanation: "Admin task only you can complete — add it to your queue.",
  },
  {
    id: "e7", from: "CryptoDeals Pro", email: "promo@cryptodealspro.com", role: "Marketing",
    subject: "💰 EARN 1000% APY — Limited time offer!!!",
    body: "CONGRATULATIONS! You've been selected for exclusive yield farming. Connect wallet NOW before it pumps!",
    priority: "low", correct: "archive",
    explanation: "Classic DeFi spam — guaranteed APY, urgency pressure, wallet connect request.",
  },
  {
    id: "e8", from: "Alex Morgan", email: "alex@startup.co", role: "Head of Product",
    subject: "Investor deck needed by 3pm TODAY ⚡",
    body: "Series A call at 4pm. Need updated traction slide — DAU/MAU, conversion, retention. You have those numbers.",
    priority: "urgent", correct: "reply",
    explanation: "High-stakes deliverable with a hard deadline — must respond and deliver.",
  },
  {
    id: "e9", from: "Malik Ibrahim", email: "malik@startup.co", role: "Junior Developer",
    subject: "Can't push to main — access denied",
    body: "Been trying to push my feature branch for an hour. Keep getting 'access denied' on main. Can you fix this?",
    priority: "medium", correct: "delegate",
    explanation: "Repository permissions = DevOps / Dimas territory. Not your job.",
  },
  {
    id: "e10", from: "Finance Team", email: "finance@startup.co", role: "Finance",
    subject: "Invoice #4821 — Overdue 14 days — AWS",
    body: "Cloud infrastructure invoice for $3,200 is 14 days overdue. Please approve payment or escalate to accounting.",
    priority: "medium", correct: "delegate",
    explanation: "Invoice approvals belong to Finance unless you are the budget owner.",
  },
  {
    id: "e11", from: "Rina Santoso", email: "rina@startup.co", role: "UI/UX Designer",
    subject: "🎂 Happy Birthday Marcus!!",
    body: "Everyone! Marcus Chen's birthday is today! We're getting cake at 3pm in the kitchen. Join us! 🎉",
    priority: "low", correct: "archive",
    explanation: "Social announcement — no action required (unless you like cake).",
  },
  {
    id: "e12", from: "David Kim", email: "david@gmail.com", role: "Friend",
    subject: "Bro have you seen this token??",
    body: "Dude you HAVE to check out $MOONSHOT. My friend made 10x in 3 days. Are you in?? Reply now before it pumps!!!",
    priority: "low", correct: "archive",
    explanation: "FOMO bait — classic pump signal. Archive and educate your friend later.",
  },
  {
    id: "e13", from: "Alex Morgan", email: "alex@startup.co", role: "Head of Product",
    subject: "Quarterly review TOMORROW — bring metrics",
    body: "Product review at 10am tomorrow. Bring: DAU/MAU, conversion rate, week-1 retention. Don't show up empty-handed.",
    priority: "high", correct: "reply",
    explanation: "Deliverable with a deadline from your boss — start preparing now.",
  },
  {
    id: "e14", from: "DevOps Monitor", email: "alerts@monitoring.io", role: "Automated Alert",
    subject: "🔴 CRITICAL: API response time >5000ms",
    body: "Your main API endpoint has been responding >5000ms for 10 minutes. Error rate: 34%. Immediate action required.",
    priority: "urgent", correct: "reply",
    explanation: "34% error rate = production emergency. All hands on deck.",
  },
  {
    id: "e15", from: "Evelyn Reed", email: "evelyn@vc-firm.io", role: "Venture Capitalist",
    subject: "Following up — due diligence docs pending",
    body: "Our team is ready to proceed but still waiting for the technical due diligence package and cap table. When can you send?",
    priority: "high", correct: "reply",
    explanation: "VC follow-up for potential funding — high priority, respond promptly.",
  },
];

const PRIORITY_COLOR: Record<Priority, string> = {
  urgent: "text-red-400 bg-red-500/10 border-red-500/20",
  high:   "text-orange-400 bg-orange-500/10 border-orange-500/20",
  medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  low:    "text-zinc-400 bg-white/[0.04] border-white/[0.06]",
};

const PRIORITY_LABEL: Record<Priority, string> = {
  urgent: "🔴 URGENT", high: "🟠 HIGH", medium: "🟡 MEDIUM", low: "⚪ LOW",
};

const LOCATION_BONUS: Record<string, number> = {
  loc_home: 1.0,   loc_bed: 1.0,
  loc_workspace: 1.15, loc_coworking: 1.15,
  loc_cafe: 1.05,  loc_food_street: 1.0,
  loc_web3_hub: 1.1, loc_crypto_exchange: 1.0,
  loc_gym: 1.0,    loc_market: 1.0,
  loc_park: 1.0,   loc_game_center: 1.0,
};

type Phase = "playing" | "feedback" | "ended";

export default function InboxZero() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyMoney, modifyEnergy } = usePlayerStore();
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

  const locationBonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  useEffect(() => {
    if (activeMiniGame === 'inbox_zero') modifyEnergy(-5);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);
  const email = EMAILS[idx];
  const total = EMAILS.length;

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
    gainSkillXp("sk_time_management", Math.round(earned * 0.6));
    gainSkillXp("sk_communication", Math.round(earned * 0.4));
    const money = Math.round((correct / total) * 15 * locationBonus);
    setMoneyEarned(money);
    modifyMoney(money);
  };

  const choose = (action: Action) => {
    if (phase !== "playing") return;
    const ok = action === email.correct;
    setLastOk(ok);
    if (ok) {
      const streakBonus = Math.min(streak + 1, 5) * 2;
      setScore(s => s + 10 + streakBonus);
      setStreak(s => s + 1);
      setCorrect(c => c + 1);
    } else {
      setScore(s => Math.max(0, s - 5));
      setStreak(0);
    }
    setPhase("feedback");
    timerRef.current = setTimeout(advance, 1600);
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  if (activeMiniGame !== "inbox_zero") return null;

  /* ── END SCREEN ── */
  if (phase === "ended") {
    const pct = Math.round((correct / total) * 100);
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/80 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">{pct >= 80 ? "🏆" : pct >= 60 ? "👍" : "📚"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Inbox Zero — Complete</div>
            <div className="text-3xl font-black text-white mb-1">{correct} / {total} correct</div>
            <div className="text-zinc-500 text-sm mb-6">Score: {score} pts · {pct}% accuracy</div>
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl px-6 py-4 mb-4 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">sk_time_management</div>
                <div className="text-2xl font-black text-blue-300">+{Math.round(xp * 0.6)}</div>
              </div>
              <div>
                <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">sk_communication</div>
                <div className="text-2xl font-black text-blue-300">+{Math.round(xp * 0.4)}</div>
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
            <span className="text-white font-black text-sm">📧 Inbox Zero</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Work Shift</span>
          </div>
          <div className="flex items-center gap-4">
            {/* Streak */}
            {streak > 0 && (
              <div className="flex items-center gap-1 text-orange-400 font-black text-sm">
                <Flame size={14} /> {streak}
              </div>
            )}
            {/* Progress */}
            <div className="text-zinc-500 text-[11px] font-bold">{idx + 1} / {total}</div>
            {/* Score */}
            <div className="text-white font-black text-sm">{score} pts</div>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black ml-1">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-white/[0.04] shrink-0">
          <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${((idx) / total) * 100}%` }} />
        </div>

        {/* Email card */}
        <div className="flex-1 flex flex-col justify-center px-8 py-4 relative overflow-hidden">

          {/* Result overlay */}
          {phase === "feedback" && (
            <div className={`absolute inset-0 flex flex-col items-center justify-center z-10 ${lastOk ? "bg-emerald-500/10" : "bg-red-500/10"} transition-all`}>
              <div className="text-5xl mb-3">{lastOk ? "✅" : "❌"}</div>
              <div className={`text-lg font-black ${lastOk ? "text-emerald-400" : "text-red-400"}`}>
                {lastOk ? `+${10 + Math.min(streak, 5) * 2} pts${streak >= 2 ? ` 🔥 Streak x${streak}!` : ""}` : "-5 pts"}
              </div>
              <div className="text-zinc-400 text-sm mt-2 text-center max-w-md px-4">
                {email.explanation}
              </div>
              <div className="text-zinc-600 text-[10px] mt-3 uppercase tracking-widest font-bold">
                Correct: {email.correct.toUpperCase()}
              </div>
            </div>
          )}

          {/* Email content */}
          <div
            key={animKey}
            className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-6 max-w-2xl w-full mx-auto"
            style={{ animation: "slideInRight 0.25s ease-out" }}
          >
            {/* Email header */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-white font-bold text-[14px]">{email.from}</span>
                  <span className="text-zinc-600 text-[10px]">&lt;{email.email}&gt;</span>
                </div>
                <div className="text-zinc-500 text-[11px]">{email.role}</div>
              </div>
              <span className={`shrink-0 text-[10px] font-black px-2.5 py-1 rounded-full border ${PRIORITY_COLOR[email.priority]}`}>
                {PRIORITY_LABEL[email.priority]}
              </span>
            </div>

            <div className="text-white font-bold text-[15px] mb-3">{email.subject}</div>
            <div className="text-zinc-400 text-[13px] leading-relaxed italic">"{email.body}"</div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="px-8 pb-5 shrink-0">
          <div className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] text-center mb-3">What do you do?</div>
          <div className="flex gap-3 justify-center">
            <ActionBtn
              icon={<Reply size={16} />}
              label="Reply / Handle"
              sublabel="It's your responsibility"
              color="text-blue-400 border-blue-500/20 hover:bg-blue-500/10 hover:border-blue-500/40"
              onClick={() => choose("reply")}
              disabled={phase !== "playing"}
            />
            <ActionBtn
              icon={<CornerUpRight size={16} />}
              label="Delegate"
              sublabel="Someone else should own this"
              color="text-amber-400 border-amber-500/20 hover:bg-amber-500/10 hover:border-amber-500/40"
              onClick={() => choose("delegate")}
              disabled={phase !== "playing"}
            />
            <ActionBtn
              icon={<Archive size={16} />}
              label="Archive"
              sublabel="No action needed"
              color="text-zinc-400 border-white/[0.08] hover:bg-white/[0.06] hover:border-white/20"
              onClick={() => choose("archive")}
              disabled={phase !== "playing"}
            />
          </div>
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

function ActionBtn({ icon, label, sublabel, color, onClick, disabled }: {
  icon: React.ReactNode; label: string; sublabel: string;
  color: string; onClick: () => void; disabled: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex flex-col items-center gap-2 px-6 py-4 rounded-2xl border bg-white/[0.02] transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed hover:-translate-y-0.5 active:scale-95 ${color} w-44`}
    >
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="font-black text-[13px]">{label}</span>
      </div>
      <span className="text-[10px] text-zinc-600 text-center">{sublabel}</span>
    </button>
  );
}
