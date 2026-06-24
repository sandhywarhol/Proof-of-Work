"use client";

import { usePlayerStore } from "@/store/playerStore";
import { useEconomyStore } from "@/store/economyStore";
import { Wrench, X, Car, Home, Sofa, TrendingDown } from "lucide-react";
import personalAssetsData from "@/data/personal-assets.json";
import { PersonalAsset } from "@/types/economy";
import React from "react";

interface Props { isOpen: boolean; onClose: () => void; }

const CONDITION_COLOR = (c: number) =>
  c >= 60 ? 'bg-emerald-400' : c >= 30 ? 'bg-amber-400' : 'bg-red-500';

const CATEGORY_ICON: Record<string, React.ReactElement> = {
  Vehicle: <Car size={20} className="text-orange-400" />,
  House:   <Home size={20} className="text-amber-400" />,
  Luxury:  <Sofa size={20} className="text-purple-400" />,
};

function AssetCard({ item, owned, canAfford, onBuy, onRepair, onSell }: {
  item: PersonalAsset;
  owned: PersonalAsset | undefined;
  canAfford: boolean;
  onBuy: () => void;
  onRepair: () => void;
  onSell: () => void;
}) {
  const condition = owned?.condition ?? 100;

  return (
    <div className="bg-black/40 border border-white/5 rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center">
            {CATEGORY_ICON[item.category] ?? <Home size={20} className="text-zinc-400" />}
          </div>
          <div>
            <div className="text-white font-bold text-sm">{item.name.id}</div>
            <div className="text-zinc-500 text-[10px] uppercase tracking-widest">{item.category}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-white font-black">${item.price.toLocaleString()}</div>
          {item.maintenanceCostPerDay > 0 && (
            <div className="text-zinc-600 text-[10px]">${item.maintenanceCostPerDay}/day maint.</div>
          )}
        </div>
      </div>

      {item.description && (
        <p className="text-zinc-500 text-[11px] leading-relaxed">{item.description.id}</p>
      )}

      {/* Buffs */}
      <div className="flex flex-wrap gap-1.5">
        {item.buffs.travelCostFree && (
          <span className="text-[10px] bg-orange-500/15 text-orange-400 px-2 py-0.5 rounded-full font-bold">
            Perjalanan Gratis
          </span>
        )}
        {item.buffs.livingCostReduction && (
          <span className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
            -${item.buffs.livingCostReduction}/day biaya hidup
          </span>
        )}
        {item.buffs.skillXpMultiplier && item.buffs.skillXpMultiplier > 1 && (
          <span className="text-[10px] bg-cyan-500/15 text-cyan-400 px-2 py-0.5 rounded-full font-bold">
            +{Math.round((item.buffs.skillXpMultiplier - 1) * 100)}% XP
          </span>
        )}
        {item.buffs.dailyHappiness && (
          <span className="text-[10px] bg-yellow-500/15 text-yellow-400 px-2 py-0.5 rounded-full font-bold">
            +{item.buffs.dailyHappiness} mood/day
          </span>
        )}
        {item.buffs.dailyStressReduction && (
          <span className="text-[10px] bg-purple-500/15 text-purple-400 px-2 py-0.5 rounded-full font-bold">
            -{item.buffs.dailyStressReduction} stress/day
          </span>
        )}
        {item.buffs.dailyEnergyBonus && (
          <span className="text-[10px] bg-blue-500/15 text-blue-400 px-2 py-0.5 rounded-full font-bold">
            +{item.buffs.dailyEnergyBonus} energy/day
          </span>
        )}
        {item.buffs.projectContributionPerDay && (
          <span className="text-[10px] bg-indigo-500/15 text-indigo-400 px-2 py-0.5 rounded-full font-bold">
            +{item.buffs.projectContributionPerDay} work/day
          </span>
        )}
      </div>

      {/* Owned — condition + actions */}
      {owned ? (
        <div className="border-t border-white/5 pt-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">Kondisi</span>
            <span className={condition >= 50 ? 'text-emerald-400' : condition >= 25 ? 'text-amber-400' : 'text-red-400'}>
              {condition.toFixed(0)}%
              {condition < 25 && ' ⚠ Menurun'}
              {condition < 10 && ' ✕ Rusak'}
            </span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${CONDITION_COLOR(condition)}`} style={{ width: `${condition}%` }} />
          </div>
          <div className="flex gap-2 mt-1">
            <button onClick={onRepair}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold hover:bg-amber-500/25 transition-colors border border-amber-500/20">
              <Wrench size={12} /> Perbaiki (${item.repairCost})
            </button>
            <button onClick={onSell}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-xs font-bold hover:bg-zinc-700 transition-colors border border-white/5">
              <TrendingDown size={12} /> Jual (${owned.currentValue.toLocaleString()})
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-auto pt-3 border-t border-white/5">
          <button onClick={onBuy} disabled={!canAfford}
            className="w-full bg-white/10 hover:bg-white/20 text-white font-bold py-2 rounded-xl transition-colors disabled:opacity-40 text-sm">
            {canAfford ? 'Beli' : `Butuh $${(item.price - 0).toLocaleString()}`}
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomeDepotModal({ isOpen, onClose }: Props) {
  const { stats, modifyMoney, day } = usePlayerStore();
  const { personalAssets, buyPersonalAsset, sellPersonalAsset, repairPersonalAsset } = useEconomyStore();

  if (!isOpen) return null;

  const allItems  = personalAssetsData as PersonalAsset[];
  const vehicles  = allItems.filter(a => a.category === 'Vehicle');
  const housing   = allItems.filter(a => a.category === 'House');
  const furniture = allItems.filter(a => a.category === 'Luxury');

  const handleBuy = (item: PersonalAsset) => {
    if (stats.money >= item.price) {
      modifyMoney(-item.price);
      buyPersonalAsset(item, day);
    }
  };

  const handleRepair = (item: PersonalAsset) => {
    if (stats.money >= item.repairCost) {
      modifyMoney(-item.repairCost);
      repairPersonalAsset(item.id);
    }
  };

  const handleSell = (item: PersonalAsset) => {
    const owned = personalAssets.find(a => a.id === item.id);
    if (!owned) return;
    modifyMoney(owned.currentValue);
    sellPersonalAsset(item.id);
  };

  const Section = ({ title, items }: { title: string; items: PersonalAsset[] }) => (
    <div className="mb-8">
      <h2 className="text-sm font-black text-zinc-500 uppercase tracking-widest mb-4">{title}</h2>
      <div className="grid grid-cols-2 gap-4">
        {items.map(item => (
          <AssetCard
            key={item.id}
            item={item}
            owned={personalAssets.find(a => a.id === item.id)}
            canAfford={stats.money >= item.price}
            onBuy={() => handleBuy(item)}
            onRepair={() => handleRepair(item)}
            onSell={() => handleSell(item)}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[900px] h-[80vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans">
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-orange-500/10 shrink-0">
          <div className="flex items-center gap-4">
            <Wrench size={24} className="text-orange-500" />
            <div>
              <h1 className="text-2xl font-black text-white uppercase tracking-widest">Home Depot</h1>
              <p className="text-zinc-500 text-xs mt-0.5">Kendaraan, hunian, dan furnitur — semuanya menambah buff harian</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-black px-4 py-2 rounded-xl text-sm">
              ${stats.money.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <button onClick={onClose} className="text-zinc-400 hover:text-white bg-white/5 p-2 rounded-full border border-white/10">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <Section title="Kendaraan — perjalanan gratis + happiness" items={vehicles} />
          <Section title="Hunian — kurangi biaya hidup + stress" items={housing} />
          <Section title="Furnitur & Aksesori Ruang Kerja" items={furniture} />
        </div>
      </div>
    </div>
  );
}
