"use client";

import { useLocationStore } from "@/store/locationStore";
import { usePlayerStore } from "@/store/playerStore";
import { encounterEngine } from "@/services/encounterEngine";
import { 
  Map, MapPin, Zap, DollarSign, Clock, ArrowRight, AlertCircle, Lock,
  Home, Briefcase, Coffee, Heart, ShoppingCart, Sun, Coins, Users, UtensilsCrossed, Gamepad,
  Building, Monitor, Wrench
} from "lucide-react";
import { useEconomyStore } from "@/store/economyStore";
import { useState, useEffect } from "react";

interface LocationMapProps {
  isOpen: boolean;
  onClose: () => void;
}

// Center percentage coordinates corresponding to the drawn boxes on Map.png (1536 x 1024)
const MAP_COORDINATES: Record<string, { left: string; top: string }> = {
  loc_home:            { left: '10.09%', top: '14.17%' },
  loc_bed:             { left: '10.09%', top: '22.00%' }, // placed below home
  loc_workspace:       { left: '36.13%', top: '36.63%' },
  loc_web3_hub:        { left: '66.08%', top: '49.32%' },
  loc_cafe:            { left: '84.96%', top: '62.02%' },
  loc_gym:             { left: '77.80%', top: '16.12%' },
  loc_market:          { left: '62.17%', top: '81.55%' },
  loc_park:            { left: '23.11%', top: '27.84%' },
  loc_crypto_exchange: { left: '44.34%', top: '9.48%'  },
  loc_coworking:       { left: '85.61%', top: '42.49%' },
  loc_food_street:     { left: '9.83%',  top: '73.15%' },
  loc_game_center:     { left: '80.40%', top: '88.38%' },
  loc_bank:            { left: '50.00%', top: '28.00%' },
  loc_electronics_store: { left: '40.00%', top: '65.00%' },
  loc_home_depot:      { left: '20.00%', top: '85.00%' },
};

const LOCATION_ICONS: Record<string, React.ComponentType<any>> = {
  loc_home: Home,
  loc_bed: Heart,
  loc_workspace: Briefcase,
  loc_web3_hub: Users,
  loc_cafe: Coffee,
  loc_gym: Heart,
  loc_market: ShoppingCart,
  loc_park: Sun,
  loc_crypto_exchange: Coins,
  loc_coworking: Users,
  loc_food_street: UtensilsCrossed,
  loc_game_center: Gamepad,
  loc_bank: Building,
  loc_electronics_store: Monitor,
  loc_home_depot: Wrench,
};

export default function LocationMap({ isOpen, onClose }: LocationMapProps) {
  const { locations, unlockedLocations, currentLocationId, travelTo, unlockLocation } = useLocationStore();
  const { stats, modifyEnergy, modifyMoney } = usePlayerStore();
  const { personalAssets } = useEconomyStore();
  const [travelError, setTravelError] = useState<string | null>(null);
  const [selectedLocId, setSelectedLocId] = useState<string | null>(null);

  const maxMobility = personalAssets.reduce((max, asset) => Math.max(max, asset.buffs?.mobilityBonus || 1), 1);


  // Auto-unlock locations if requirements are met when player opens the map
  useEffect(() => {
    if (!isOpen) return;
    locations.forEach(loc => {
      if (!unlockedLocations.includes(loc.id) && loc.unlockRequirements) {
        const req = loc.unlockRequirements;
        let meets = true;
        if (req.minMoney !== undefined && stats.money < req.minMoney) meets = false;
        if (req.minReputation !== undefined && stats.reputation < req.minReputation) meets = false;
        if (meets) {
          unlockLocation(loc.id);
        }
      }
    });
  }, [isOpen, locations, unlockedLocations, stats.money, stats.reputation, unlockLocation]);

  if (!isOpen) return null;

  const showError = (msg: string) => {
    setTravelError(msg);
    setTimeout(() => setTravelError(null), 3000);
  };

  const handleTravel = (locationId: string) => {
    const loc = locations.find(l => l.id === locationId);
    if (!loc) return;

    const adjustedCost = {
      energy: Math.floor(loc.travelCost.energy / maxMobility),
      money: Math.floor(loc.travelCost.money / maxMobility),
      time: Number((loc.travelCost.time / maxMobility).toFixed(1))
    };

    if (stats.energy < adjustedCost.energy) { showError("Not enough energy to travel here."); return; }
    if (stats.money < adjustedCost.money) { showError(`Need $${adjustedCost.money} to travel here.`); return; }

    const success = travelTo(locationId);
    if (success) {
      modifyEnergy(-adjustedCost.energy);
      modifyMoney(-adjustedCost.money);
      onClose(); // close map immediately so dialogue can show over the new background
      const currentDay = usePlayerStore.getState().day;
      setTimeout(() => encounterEngine.rollForEncounter(locationId, currentDay), 600);
    }
  };

  // Determine active location to show in details
  const activeLocId = selectedLocId || currentLocationId;
  const activeLoc = locations.find(l => l.id === activeLocId) || locations[0];
  const isUnlocked = true; // For temporary free mode, all locations are unlocked
  const isCurrent = currentLocationId === activeLoc.id;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60">
      <div className="w-full max-w-[1200px] h-[85vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-[32px] overflow-hidden font-sans relative">
        
        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/40 shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300 tracking-[0.15em] uppercase flex items-center gap-3">
              <Map size={24} className="text-emerald-500 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              World Map
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2">
              <MapPin size={16} className="text-emerald-400" />
              <span className="text-emerald-300 font-black text-sm">
                Current: {locations.find(l => l.id === currentLocationId)?.name.en || 'Unknown'}
              </span>
            </div>
            <button onClick={onClose} className="text-zinc-400 hover:text-white cursor-pointer bg-white/5 hover:bg-white/10 p-2 rounded-full border border-white/10 transition-colors">
              <span className="sr-only">Close</span>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>

        {/* Travel error */}
        {travelError && (
          <div className="mx-8 mt-4 flex items-center gap-3 bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-xs font-bold animate-pulse">
            <AlertCircle size={16} /> {travelError}
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          
          {/* Left Side: Map Visual */}
          <div className="flex-1 flex items-center justify-center bg-zinc-900/40 p-6 overflow-hidden relative">
            <div 
              className="relative w-full max-w-[900px] aspect-[1536/1024] bg-contain bg-no-repeat bg-center shadow-inner rounded-2xl overflow-hidden border border-white/5"
              style={{ backgroundImage: "url('/images/Background/Map.png')" }}
            >
              {locations.map((loc) => {
                const isLocUnlocked = true; // For temporary free mode, all locations are unlocked
                const isLocCurrent = currentLocationId === loc.id;
                const coords = MAP_COORDINATES[loc.id] || { left: '50%', top: '50%' };
                const IconComponent = LOCATION_ICONS[loc.id] || MapPin;
                
                return (
                  <button
                    key={loc.id}
                    onMouseEnter={() => setSelectedLocId(loc.id)}
                    onMouseLeave={() => setSelectedLocId(null)}
                    onClick={() => {
                      if (isLocUnlocked && !isLocCurrent) {
                        handleTravel(loc.id);
                      }
                    }}
                    disabled={!isLocUnlocked}
                    style={{
                      position: 'absolute',
                      left: coords.left,
                      top: coords.top,
                      transform: 'translate(-50%, -50%)',
                      minWidth: '9.5%',
                      minHeight: '5.0%',
                    }}
                    className={`absolute flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all shadow-[0_4px_12px_rgba(0,0,0,0.35)] cursor-pointer select-none group border-2 ${
                      isLocCurrent 
                        ? 'bg-emerald-500 text-black border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.5)] z-20' 
                        : isLocUnlocked 
                          ? 'bg-[#f0ead8] text-[#18180f] border-transparent hover:border-emerald-500 hover:scale-[1.04] active:scale-[0.98] z-10'
                          : 'bg-zinc-800/85 text-zinc-500 border-zinc-700/50 cursor-not-allowed opacity-60 z-0'
                    }`}
                  >
                    {isLocUnlocked ? (
                      <>
                        <IconComponent size={10} className={isLocCurrent ? "text-black animate-pulse" : "text-zinc-700 group-hover:text-emerald-600"} />
                        <span className="whitespace-nowrap">{loc.name.en}</span>
                      </>
                    ) : (
                      <>
                        <Lock size={10} className="text-zinc-500" />
                        <span className="text-[8px] font-bold tracking-normal italic text-zinc-500">Locked</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Side: Location Info Panel */}
          <div className="w-[340px] border-l border-white/10 bg-zinc-950 p-6 flex flex-col justify-between shrink-0 overflow-y-auto custom-scrollbar">
            <div>
              {/* Location Image / Card Header */}
              <div className="h-36 rounded-2xl overflow-hidden relative mb-5 border border-white/5 bg-zinc-900 shadow-md">
                <img 
                  src={activeLoc.backgroundImage || "/images/Background/homepage.png"} 
                  alt={activeLoc.name.en}
                  className={`w-full h-full object-cover ${!isUnlocked ? "grayscale blur-sm opacity-35" : ""}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
                <div className="absolute bottom-3 left-4">
                  <span className="bg-white/10 border border-white/10 text-white text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full backdrop-blur-sm">
                    {activeLoc.category}
                  </span>
                </div>
              </div>

              {/* Title & Description */}
              <div className="mb-6">
                <h2 className="text-2xl font-black text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                  {activeLoc.name.en}
                </h2>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  {isUnlocked ? activeLoc.description.en : "Visit other areas to unlock this location."}
                </p>
              </div>

              {/* Unlock Requirements (if locked) */}
              {!isUnlocked && activeLoc.unlockRequirements && (
                <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-4 mb-6">
                  <div className="text-[10px] uppercase tracking-wider text-red-400 font-black mb-2 flex items-center gap-1.5">
                    <Lock size={12} /> Unlock Requirements
                  </div>
                  <ul className="text-xs text-zinc-400 space-y-1.5 list-disc pl-4 font-medium">
                    {activeLoc.unlockRequirements.minMoney !== undefined && (
                      <li className={stats.money >= activeLoc.unlockRequirements.minMoney ? "text-emerald-400" : "text-zinc-400"}>
                        Capital: ${activeLoc.unlockRequirements.minMoney} (You have: ${stats.money.toLocaleString()})
                      </li>
                    )}
                    {activeLoc.unlockRequirements.minReputation !== undefined && (
                      <li className={stats.reputation >= activeLoc.unlockRequirements.minReputation ? "text-emerald-400" : "text-zinc-400"}>
                        Reputation: {activeLoc.unlockRequirements.minReputation} (You have: {stats.reputation})
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Active Buffs (if unlocked) */}
              {isUnlocked && activeLoc.buffs.length > 0 && (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
                  <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-black mb-2.5">
                    Active Location Buffs
                  </div>
                  <div className="flex flex-col gap-2">
                    {activeLoc.buffs.map((buff, i) => (
                      <div key={i} className="flex justify-between items-center bg-white/5 border border-white/5 rounded-xl px-3.5 py-2">
                        <span className="text-zinc-300 text-xs font-bold">
                          {buff.type.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                        <span className="text-emerald-400 text-xs font-black">
                          +{(buff.value * 100 - 100).toFixed(0)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Travel CTA Bar */}
            <div className="border-t border-white/10 pt-5 mt-auto">
              {isCurrent ? (
                <div className="w-full text-center py-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-black rounded-2xl text-xs uppercase tracking-widest">
                  Current Location
                </div>
              ) : isUnlocked ? (
                <div className="flex flex-col gap-4">
                  {/* Costs */}
                  <div className="flex items-center justify-around bg-zinc-900/60 rounded-xl p-3 border border-white/5 relative">
                    {maxMobility > 1 && (
                       <div className="absolute -top-3 right-2 bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border border-emerald-500/30">
                         Vehicle Bonus ({maxMobility}x)
                       </div>
                    )}
                    <div className="flex flex-col items-center">
                      <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold mb-0.5">Energy</span>
                      <div className="flex items-center gap-0.5 text-yellow-400 text-xs font-black">
                        <Zap size={12} /> {activeLoc.travelCost.energy > 0 ? `-${Math.floor(activeLoc.travelCost.energy / maxMobility)}` : 'FREE'}
                      </div>
                    </div>
                    <div className="w-px h-6 bg-white/10" />
                    <div className="flex flex-col items-center">
                      <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold mb-0.5">Money</span>
                      <div className="flex items-center gap-0.5 text-emerald-400 text-xs font-black">
                        <DollarSign size={12} /> {activeLoc.travelCost.money > 0 ? `-${Math.floor(activeLoc.travelCost.money / maxMobility)}` : 'FREE'}
                      </div>
                    </div>
                    <div className="w-px h-6 bg-white/10" />
                    <div className="flex flex-col items-center">
                      <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold mb-0.5">Time</span>
                      <div className="flex items-center gap-0.5 text-zinc-300 text-xs font-black">
                        <Clock size={12} /> {activeLoc.travelCost.time > 0 ? `${Number((activeLoc.travelCost.time / maxMobility).toFixed(1))}h` : 'FREE'}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleTravel(activeLoc.id)}
                    disabled={stats.energy < Math.floor(activeLoc.travelCost.energy / maxMobility) || stats.money < Math.floor(activeLoc.travelCost.money / maxMobility)}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 active:scale-[0.98] text-black font-black py-4 px-6 rounded-2xl text-xs tracking-widest uppercase transition-all shadow-[0_4px_20px_rgba(16,185,129,0.3)] disabled:opacity-40 disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed disabled:shadow-none cursor-pointer"
                  >
                    Travel Now <ArrowRight size={14} />
                  </button>
                </div>
              ) : (
                <div className="w-full text-center py-3 bg-zinc-900 border border-white/5 text-zinc-500 font-black rounded-2xl text-xs uppercase tracking-widest flex items-center justify-center gap-1.5">
                  <Lock size={12} /> Locked
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
