"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useActivityStore } from "@/store/activityStore";
import { usePlayerStore } from "@/store/playerStore";
import { useLocationStore } from "@/store/locationStore";
import { X } from "lucide-react";

interface Notif {
  id: number;
  app: string;
  msg: string;
  emoji: string;
  speed: number; // ms to fill sound bar
}

const NOTIFS: Notif[] = [
  { id:  0, app: "Markets",     msg: "ETH just dropped 20% 📉",                   emoji: "📊", speed: 3600 },
  { id:  1, app: "Messages",    msg: "Rina Santoso: hey… you awake? 👀",           emoji: "💬", speed: 3200 },
  { id:  2, app: "Twitter/X",   msg: "BTC hits ALL-TIME HIGH 🚀",                  emoji: "🐦", speed: 3000 },
  { id:  3, app: "Delivery",    msg: "Your late-night order is 2 min away 🍜",     emoji: "🛵", speed: 2800 },
  { id:  4, app: "Instagram",   msg: "Someone viewed your story 3× in a row 🔥",  emoji: "📸", speed: 2600 },
  { id:  5, app: "Messages",    msg: "David Kim: bro you up??? 🌙",                emoji: "💬", speed: 2400 },
  { id:  6, app: "LinkedIn",    msg: "A recruiter just viewed your profile 👁️",   emoji: "💼", speed: 2200 },
  { id:  7, app: "Tinder",      msg: "You got a new match 😏",                     emoji: "🔥", speed: 2000 },
  { id:  8, app: "Reddit",      msg: "Your crypto post is blowing up 💬",          emoji: "👾", speed: 1900 },
  { id:  9, app: "Messages",    msg: "Alex Morgan: we need to talk tomorrow…",     emoji: "💬", speed: 1800 },
  { id: 10, app: "Alarm",       msg: "REMINDER: 5am gym session ⏰",               emoji: "⏰", speed: 1600 },
  { id: 11, app: "Unknown",     msg: "Someone is watching your story still… 👀",  emoji: "🤫", speed: 1400 },
];

const MAX_STRIKES = 3;
const LOCATION_BONUS: Record<string, number> = {
  loc_bed: 1.3, loc_home: 1.0, loc_workspace: 1.0, loc_coworking: 1.0,
  loc_cafe: 1.0, loc_food_street: 1.0, loc_web3_hub: 1.0, loc_crypto_exchange: 1.0,
  loc_gym: 1.0, loc_market: 1.0, loc_park: 1.0, loc_game_center: 1.1,
};

type Phase = "playing" | "busted" | "success";

export default function MidnightMischief() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { gainSkillXp, modifyEnergy, stats, updateStats } = usePlayerStore();
  const { currentLocationId } = useLocationStore();
  const bonus = LOCATION_BONUS[currentLocationId] ?? 1.0;

  const [phase,     setPhase]     = useState<Phase>("playing");
  const [notifIdx,  setNotifIdx]  = useState(0);
  const [soundPct,  setSoundPct]  = useState(0);
  const [strikes,   setStrikes]   = useState(0);
  const [dismissed, setDismissed] = useState(0);
  const [shake,     setShake]     = useState(false);
  const [tapped,    setTapped]    = useState(false);
  const [zzz,       setZzz]       = useState(0);
  const intervalRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const dismissedRef = useRef(0);

  const clearTickInterval = () => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  };

  // Reset on open; stop intervals on close
  useEffect(() => {
    if (activeMiniGame === "midnight_mischief") {
      clearTickInterval();
      setPhase("playing"); setNotifIdx(0); setSoundPct(0);
      setStrikes(0); setDismissed(0); dismissedRef.current = 0;
      setTapped(false); setShake(false);
    }
    return () => clearTickInterval();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  const advanceNotif = useCallback((nextIdx: number, nextStrikes: number) => {
    if (nextIdx >= NOTIFS.length) {
      // Use ref for dismissed count to avoid stale closure
      const xp = Math.round((dismissedRef.current * 15 + (MAX_STRIKES - nextStrikes) * 20) * bonus);
      gainSkillXp("sk_time_management", Math.round(xp * 0.6));
      gainSkillXp("sk_discipline",      Math.round(xp * 0.4));
      updateStats({
        happiness: Math.min(100, stats.happiness + 10),
        stress: Math.max(0, stats.stress - 12),
      });
      setPhase("success");
      return;
    }
    setTapped(false);
    setSoundPct(0);
    setNotifIdx(nextIdx);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bonus]);

  useEffect(() => {
    if (phase !== "playing") { clearTickInterval(); return; }
    const current = NOTIFS[notifIdx];
    if (!current) return;

    clearTickInterval();
    const step = 100; // ms per tick
    const increment = (step / current.speed) * 100;

    intervalRef.current = setInterval(() => {
      setSoundPct(prev => {
        const next = prev + increment;
        if (next >= 100) {
          clearTickInterval();
          // STRIKE
          setStrikes(s => {
            const ns = s + 1;
            if (ns >= MAX_STRIKES) {
              setPhase("busted");
            } else {
              setShake(true);
              setTimeout(() => setShake(false), 600);
              setTimeout(() => advanceNotif(notifIdx + 1, ns), 800);
            }
            return ns;
          });
          return 100;
        }
        return next;
      });
    }, step);

    return () => clearTickInterval();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifIdx, phase]);

  // ZZZ animation ticker
  useEffect(() => {
    const t = setInterval(() => setZzz(z => (z + 1) % 3), 900);
    return () => clearInterval(t);
  }, []);

  const dismiss = () => {
    if (phase !== "playing" || tapped) return;
    setTapped(true);
    clearTickInterval();
    setSoundPct(0);
    dismissedRef.current += 1;
    setDismissed(dismissedRef.current);
    setTimeout(() => advanceNotif(notifIdx + 1, strikes), 400);
  };

  useEffect(() => {
    if (activeMiniGame === 'midnight_mischief') modifyEnergy(-8);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  if (activeMiniGame !== "midnight_mischief") return null;

  const current = NOTIFS[notifIdx];
  const strikeDots = Array(MAX_STRIKES).fill(0);

  if (phase === "success" || phase === "busted") {
    const xp = Math.round((dismissed * 15 + (MAX_STRIKES - strikes) * 20) * bonus);
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <div className="absolute bg-black/90 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}>
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">{phase === "success" ? "😴✅" : "😠"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">
              {phase === "success" ? "Mission Complete" : "Busted!"}
            </div>
            <div className="text-2xl font-black text-white mb-1">
              {phase === "success" ? "All clear — sweet dreams" : "Partner woke up!"}
            </div>
            <div className="text-zinc-500 text-sm mb-6">
              {dismissed} / {NOTIFS.length} dismissed · {strikes} stirs
            </div>
            <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl px-6 py-4 mb-4">
              <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1">XP Earned</div>
              <div className="text-3xl font-black text-indigo-300">+{xp}</div>
            </div>
            {phase === "success" && (
              <div className="flex gap-3 justify-center mb-4">
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-3 py-2 text-center">
                  <div className="text-[8px] text-zinc-500 font-black uppercase">Mood</div>
                  <div className="text-base font-black text-yellow-400">+10 😊</div>
                </div>
                <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-3 py-2 text-center">
                  <div className="text-[8px] text-zinc-500 font-black uppercase">Stress</div>
                  <div className="text-base font-black text-purple-400">-12 😌</div>
                </div>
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
      <div className="absolute bg-black/90 backdrop-blur-md flex flex-col pointer-events-auto overflow-hidden"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.05] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-white font-black text-sm">📱 Midnight Mischief</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Bed</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex gap-1.5">
              {strikeDots.map((_, i) => (
                <div key={i} className={`w-3 h-3 rounded-full border ${
                  i < strikes ? "bg-red-500 border-red-400" : "bg-transparent border-zinc-600"
                }`} />
              ))}
            </div>
            <span className="text-zinc-500 text-[11px]">{dismissed}/{NOTIFS.length}</span>
            <button onClick={closeMiniGame}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-red-500/10 border border-white/[0.08] hover:border-red-400/25 text-zinc-400 hover:text-red-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Scene */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-8 py-4 relative">

          {/* Dark room illustration */}
          <div className="relative w-full max-w-md">
            {/* Ceiling / wall */}
            <div className="absolute -inset-x-20 -top-4 h-4 bg-zinc-900" />

            {/* Bed */}
            <div className={`relative bg-zinc-800/80 rounded-2xl border border-zinc-700/40 p-4 transition-all ${shake ? "animate-[wiggle_0.1s_ease-in-out_4]" : ""}`}
              style={{ animation: shake ? "shake 0.5s ease-in-out" : undefined }}>

              {/* Headboard */}
              <div className="absolute -top-3 left-4 right-4 h-6 bg-zinc-700 rounded-t-xl border border-zinc-600/40" />

              {/* Pillow */}
              <div className="flex gap-3 mb-3">
                <div className="w-16 h-8 bg-zinc-600/60 rounded-xl border border-zinc-500/30" />
                <div className="w-24 h-8 bg-indigo-900/60 rounded-xl border border-indigo-700/30 flex items-center justify-center">
                  {/* Sleeping figure */}
                  <div className="flex items-center gap-1">
                    <div className="w-6 h-6 rounded-full bg-amber-700/70 border border-amber-600/40" />
                    <div className="w-8 h-3 rounded-full bg-zinc-600/50" />
                  </div>
                </div>
              </div>

              {/* Blanket */}
              <div className="h-12 bg-indigo-900/40 rounded-xl border border-indigo-800/30 flex items-center pl-4">
                <div className="w-20 h-6 bg-zinc-700/60 rounded-lg" />
              </div>

              {/* ZZZ */}
              <div className="absolute -top-1 right-8 text-zinc-500 font-black text-sm select-none pointer-events-none">
                {["z", "zz", "zzz"][zzz]}
              </div>

              {/* Strike flash */}
              {shake && (
                <div className="absolute inset-0 bg-red-500/20 rounded-2xl pointer-events-none animate-pulse" />
              )}
            </div>
          </div>

          {/* Phone glow */}
          <div className="relative w-full max-w-sm">
            {/* Phone */}
            <div className="relative bg-zinc-900 border border-zinc-700/50 rounded-2xl overflow-hidden shadow-[0_0_30px_rgba(99,102,241,0.15)]">

              {/* Screen top bar */}
              <div className="flex items-center justify-between px-4 py-2 bg-black/60 border-b border-zinc-800">
                <span className="text-zinc-400 text-[10px] font-bold">2:47 AM</span>
                <div className="flex gap-1 items-center">
                  <span className="text-zinc-500 text-[10px]">📶</span>
                  <span className="text-zinc-500 text-[10px]">🔋</span>
                </div>
              </div>

              {/* Notification */}
              {current && (
                <div
                  onClick={dismiss}
                  className={`px-4 py-3 flex items-start gap-3 cursor-pointer active:scale-[0.98] transition-all select-none ${
                    tapped ? "bg-emerald-500/10 border-l-2 border-emerald-500/50" : "bg-zinc-800/60 hover:bg-zinc-700/50"
                  }`}
                >
                  <span className="text-2xl mt-0.5 shrink-0">{current.emoji}</span>
                  <div className="min-w-0">
                    <div className="text-[10px] font-black text-zinc-500 uppercase tracking-wider mb-0.5">{current.app}</div>
                    <div className="text-sm text-zinc-200 font-medium leading-snug">{current.msg}</div>
                  </div>
                  {!tapped && (
                    <div className="shrink-0 text-[10px] text-indigo-400 font-bold mt-0.5 animate-pulse">TAP</div>
                  )}
                  {tapped && (
                    <div className="shrink-0 text-[10px] text-emerald-400 font-bold mt-0.5">✓</div>
                  )}
                </div>
              )}

              {/* Sound bar */}
              {current && !tapped && (
                <div className="px-4 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] text-zinc-600 font-bold w-12">🔊 Sound</span>
                    <div className="flex-1 h-1.5 bg-zinc-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-none ${
                          soundPct > 70 ? "bg-red-500" : soundPct > 40 ? "bg-amber-500" : "bg-indigo-500"
                        }`}
                        style={{ width: `${soundPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-zinc-600 font-bold w-8 text-right">{Math.round(soundPct)}%</span>
                  </div>
                </div>
              )}
              {tapped && (
                <div className="px-4 pb-3">
                  <div className="text-[10px] text-emerald-400 font-bold text-center">Silenced ✓</div>
                </div>
              )}
            </div>

            <div className="text-center mt-2 text-[10px] text-zinc-600 font-bold">
              Tap notification before sound wakes your partner!
            </div>
          </div>

          {/* Progress */}
          <div className="flex gap-1.5">
            {NOTIFS.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full ${
                i < dismissed + (tapped && i === notifIdx ? 1 : 0) ? "bg-emerald-500"
                : i === notifIdx && !tapped ? "bg-indigo-400"
                : "bg-zinc-700"
              }`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
