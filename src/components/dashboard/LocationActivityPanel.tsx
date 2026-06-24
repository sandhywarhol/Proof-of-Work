"use client";

import { useLocationStore } from "@/store/locationStore";
import { usePlayerStore } from "@/store/playerStore";
import { useActivityStore, MiniGameType } from "@/store/activityStore";
import { TrendingUp, BookOpen, Coffee, Moon, Users, Zap, Award, X, Smartphone, CreditCard, Layers, Target, Mic, Hash, Trophy, Building, Monitor, Wrench } from "lucide-react";

interface ActivityDef {
  id: string;
  label: string;
  desc: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  energyCost: number;
  energyReq: number;
  colorClass: string;
  iconColorClass: string;
  game: MiniGameType | "rest" | null;
  action?: "open_bank" | "open_electronics" | "open_home_depot";
}

/*
 * Each location has exactly ONE unique activity / mini-game.
 *  game_2048         → loc_home
 *  midnight_mischief → loc_bed
 *  inbox_zero        → loc_workspace
 *  blackjack         → loc_cafe
 *  block_drop        → loc_web3_hub
 *  tap_challenge     → loc_gym
 *  trading           → loc_market, loc_crypto_exchange
 *  mini_golf         → loc_park
 *  speed_pitch       → loc_coworking
 *  memory_match      → loc_food_street
 *  bowling           → loc_game_center
 */
const LOCATION_ACTIVITIES: Record<string, ActivityDef> = {
  loc_home: {
    id: "puzzle", label: "Puzzle Night", desc: "Classic 2048 — slide tiles, reach the limit · sk_learning +XP",
    icon: Hash, energyCost: 10, energyReq: 10,
    colorClass: "bg-violet-500/15", iconColorClass: "text-violet-400",
    game: "game_2048",
  },
  loc_bed: {
    id: "mischief", label: "Midnight Mischief", desc: "Secretly browse your phone without waking anyone 📱",
    icon: Smartphone, energyCost: 5, energyReq: 5,
    colorClass: "bg-indigo-500/15", iconColorClass: "text-indigo-400",
    game: "midnight_mischief",
  },
  loc_workspace: {
    id: "shift", label: "Work Shift", desc: "Triage the inbox — sort emails by urgency · +15% XP",
    icon: Coffee, energyCost: 15, energyReq: 15,
    colorClass: "bg-blue-500/15", iconColorClass: "text-blue-400",
    game: "inbox_zero",
  },
  loc_cafe: {
    id: "blackjack", label: "Card Table", desc: "Blackjack with real stakes — bet & beat the dealer · +20% XP",
    icon: CreditCard, energyCost: 10, energyReq: 10,
    colorClass: "bg-emerald-500/15", iconColorClass: "text-emerald-400",
    game: "blackjack",
  },
  loc_web3_hub: {
    id: "block_drop", label: "Block Drop", desc: "Tetris with crypto blocks — ETH, BTC, SOL fall · +25% XP",
    icon: Layers, energyCost: 15, energyReq: 15,
    colorClass: "bg-cyan-500/15", iconColorClass: "text-cyan-400",
    game: "block_drop",
  },
  loc_gym: {
    id: "cardio", label: "Cardio Sprint", desc: "Rapid tap challenge — test your speed · +25% XP",
    icon: Zap, energyCost: 20, energyReq: 20,
    colorClass: "bg-orange-500/15", iconColorClass: "text-orange-400",
    game: "tap_challenge",
  },
  loc_market: {
    id: "trade", label: "Floor Trading", desc: "Live market conditions — price discovery · +5% XP",
    icon: TrendingUp, energyCost: 10, energyReq: 10,
    colorClass: "bg-amber-500/15", iconColorClass: "text-amber-400",
    game: "trading",
  },
  loc_park: {
    id: "golf", label: "Mini Golf", desc: "5 holes of click-drag physics golf · +25% XP in the park",
    icon: Target, energyCost: 10, energyReq: 10,
    colorClass: "bg-teal-500/15", iconColorClass: "text-teal-400",
    game: "mini_golf",
  },

  loc_coworking: {
    id: "pitch", label: "Speed Pitch", desc: "Sort startup jargon under pressure — fast & fun · +20% XP",
    icon: Mic, energyCost: 15, energyReq: 15,
    colorClass: "bg-blue-500/15", iconColorClass: "text-blue-400",
    game: "speed_pitch",
  },
  loc_food_street: {
    id: "locals", label: "Meet Locals", desc: "Memory match — faces & names of food street regulars · +15% XP",
    icon: Users, energyCost: 10, energyReq: 10,
    colorClass: "bg-rose-500/15", iconColorClass: "text-rose-400",
    game: "memory_match",
  },
  loc_game_center: {
    id: "bowling", label: "Bowling Lane", desc: "Aim + power mechanic — aim for strikes · +25% XP",
    icon: Trophy, energyCost: 15, energyReq: 15,
    colorClass: "bg-purple-500/15", iconColorClass: "text-purple-400",
    game: "bowling",
  },
  loc_bank: {
    id: "bank", label: "Enter Bank", desc: "Manage your savings and loans.",
    icon: Building, energyCost: 0, energyReq: 0,
    colorClass: "bg-emerald-500/15", iconColorClass: "text-emerald-400",
    game: null, action: "open_bank"
  },
  loc_electronics_store: {
    id: "tech", label: "Browse Tech", desc: "Buy electronics and AI subscriptions.",
    icon: Monitor, energyCost: 0, energyReq: 0,
    colorClass: "bg-cyan-500/15", iconColorClass: "text-cyan-400",
    game: null, action: "open_electronics"
  },
  loc_home_depot: {
    id: "depot", label: "Shop Depot", desc: "Buy vehicles and furniture.",
    icon: Wrench, energyCost: 0, energyReq: 0,
    colorClass: "bg-orange-500/15", iconColorClass: "text-orange-400",
    game: null, action: "open_home_depot"
  },
};

interface LocationActivityPanelProps {
  onOpenBank?: () => void;
  onOpenElectronics?: () => void;
  onOpenHomeDepot?: () => void;
}

export default function LocationActivityPanel({ onOpenBank, onOpenElectronics, onOpenHomeDepot }: LocationActivityPanelProps) {
  const { showActivityPanel, closeActivityPanel, launchMiniGame } = useActivityStore();
  const { currentLocationId, locations } = useLocationStore();
  const { stats, rest } = usePlayerStore();

  if (!showActivityPanel) return null;

  const currentLocation = locations.find(l => l.id === currentLocationId);
  const activity = LOCATION_ACTIVITIES[currentLocationId] ?? null;

  const handleActivity = () => {
    if (!activity) { closeActivityPanel(); return; }
    if (stats.energy < activity.energyReq) return;
    if (activity.game === "rest") { rest(); closeActivityPanel(); return; }
    if (activity.action === "open_bank") { onOpenBank?.(); closeActivityPanel(); return; }
    if (activity.action === "open_electronics") { onOpenElectronics?.(); closeActivityPanel(); return; }
    if (activity.action === "open_home_depot") { onOpenHomeDepot?.(); closeActivityPanel(); return; }
    if (activity.game === null) { closeActivityPanel(); return; }
    launchMiniGame(activity.game);
  };

  const noEnergy = activity ? stats.energy < activity.energyReq : false;

  return (
    <div className="flex-initial bg-black/40 backdrop-blur-2xl rounded-2xl border border-white/[0.08] overflow-hidden flex flex-col pointer-events-auto">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <div>
          <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
            {currentLocation?.name.en ?? "Location"}
          </div>
          <div className="text-sm font-black text-white mt-0.5">
            Available Activity
          </div>
        </div>
        <button onClick={closeActivityPanel} className="text-zinc-500 hover:text-white transition-colors cursor-pointer">
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col gap-3">
        {activity ? (
          <button
            onClick={handleActivity}
            disabled={noEnergy}
            className="group relative rounded-xl border p-3 transition-all text-left bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.08] hover:border-white/[0.15] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-lg ${activity.colorClass} flex items-center justify-center shrink-0`}>
                <activity.icon size={18} className={activity.iconColorClass} />
              </div>
              <div>
                <div className="text-xs font-bold text-white/90 leading-tight">{activity.label}</div>
                <div className="text-[10px] text-zinc-400 mt-1 leading-snug">{activity.desc}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/[0.05]">
              <Zap size={11} className="text-yellow-400/70" />
              <span className={`text-[10px] font-bold ${noEnergy ? "text-red-400" : "text-yellow-400/70"}`}>
                {activity.energyCost === 0 ? "Free" : `-${activity.energyCost} Energy`}
              </span>
              {noEnergy && <span className="text-[9px] text-red-400/60 ml-auto uppercase tracking-wider font-black">Need more energy</span>}
            </div>
          </button>
        ) : (
          <div className="text-center py-6 opacity-60">
            <div className="text-[10px] text-zinc-400 font-bold">Nothing to do here yet</div>
            <div className="text-[9px] text-zinc-500 mt-1 uppercase tracking-widest">Explore freely</div>
          </div>
        )}
      </div>
    </div>
  );
}
