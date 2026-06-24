"use client";

import { usePlayerStore } from "@/store/playerStore";
import { useEconomyStore } from "@/store/economyStore";
import { Monitor, X, Smartphone, Zap, CheckCircle2, Wrench, TrendingDown } from "lucide-react";
import personalAssetsData from "@/data/personal-assets.json";
import { PersonalAsset } from "@/types/economy";

interface Props { isOpen: boolean; onClose: () => void; }

const CONDITION_COLOR = (c: number) =>
  c >= 60 ? 'bg-emerald-400' : c >= 30 ? 'bg-amber-400' : 'bg-red-500';

function AssetCard({ item, owned, onBuy, onRepair, onSell }: {
  item: PersonalAsset;
  owned: PersonalAsset | undefined;
  onBuy: () => void;
  onRepair: () => void;
  onSell: () => void;
}) {
  const condition = owned?.condition ?? 100;
  const hasChoices = !!owned;

  return (
    <div className="bg-black/40 border border-white/5 rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center">
            {item.category === 'Smartphone' ? <Smartphone size={20} className="text-zinc-400" /> : <Monitor size={20} className="text-zinc-400" />}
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

      {/* Description */}
      {item.description && (
        <p className="text-zinc-500 text-[11px] leading-relaxed">{item.description.id}</p>
      )}

      {/* Buffs */}
      <div className="flex flex-wrap gap-1.5">
        {item.buffs.skillXpMultiplier && item.buffs.skillXpMultiplier > 1 && (
          <span className="text-[10px] bg-cyan-500/15 text-cyan-400 px-2 py-0.5 rounded-full font-bold">
            +{Math.round((item.buffs.skillXpMultiplier - 1) * 100)}% XP
          </span>
        )}
        {item.buffs.projectContributionPerDay && (
          <span className="text-[10px] bg-blue-500/15 text-blue-400 px-2 py-0.5 rounded-full font-bold">
            +{item.buffs.projectContributionPerDay} work/day
          </span>
        )}
        {item.buffs.dailyEnergyBonus && (
          <span className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
            +{item.buffs.dailyEnergyBonus} energy/day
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
        {/* Legacy */}
        {!item.buffs.skillXpMultiplier && item.buffs.learningBonus && item.buffs.learningBonus > 1 && (
          <span className="text-[10px] bg-cyan-500/15 text-cyan-400 px-2 py-0.5 rounded-full font-bold">
            +{Math.round((item.buffs.learningBonus - 1) * 100 * 0.5)}% XP
          </span>
        )}
      </div>

      {/* Owned: condition bar + actions */}
      {hasChoices && owned && (
        <div className="border-t border-white/5 pt-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">Kondisi</span>
            <span className={condition >= 50 ? 'text-emerald-400' : condition >= 25 ? 'text-amber-400' : 'text-red-400'}>
              {condition.toFixed(0)}%
              {condition < 25 && ' ⚠ Degraded'}
              {condition < 10 && ' ✕ Broken'}
            </span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${CONDITION_COLOR(condition)}`} style={{ width: `${condition}%` }} />
          </div>
          <div className="flex gap-2 mt-1">
            <button
              onClick={onRepair}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold hover:bg-amber-500/25 transition-colors border border-amber-500/20"
            >
              <Wrench size={12} /> Repair (${item.repairCost})
            </button>
            <button
              onClick={onSell}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-xs font-bold hover:bg-zinc-700 transition-colors border border-white/5"
            >
              <TrendingDown size={12} /> Jual (${owned.currentValue.toLocaleString()})
            </button>
          </div>
        </div>
      )}

      {/* Not owned: buy button */}
      {!hasChoices && (
        <div className="mt-auto pt-3 border-t border-white/5">
          <button onClick={onBuy} className="w-full bg-white/10 hover:bg-white/20 text-white font-bold py-2 rounded-xl transition-colors text-sm">
            Beli
          </button>
        </div>
      )}
    </div>
  );
}

export default function ElectronicsStoreModal({ isOpen, onClose }: Props) {
  const { stats, modifyMoney, day } = usePlayerStore();
  const { personalAssets, buyPersonalAsset, sellPersonalAsset, repairPersonalAsset, subscriptions, addSubscription } = useEconomyStore();

  if (!isOpen) return null;

  const allItems = (personalAssetsData as PersonalAsset[]).filter(a =>
    ['Laptop', 'PC', 'Smartphone', 'Camera'].includes(a.category)
  );
  const hasClaudePro = subscriptions.some(s => s.id === 'sub_claude_pro');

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

  const handleBuyClaudePro = () => {
    if (stats.money >= 20 && !hasClaudePro) {
      modifyMoney(-20);
      addSubscription({ id: 'sub_claude_pro', name: 'Claude Pro AI', monthlyCost: 20, buffs: { productivityBonus: 1.2 } });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[900px] h-[80vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/40 shrink-0">
          <div className="flex items-center gap-4">
            <Monitor size={24} className="text-cyan-500" />
            <h1 className="text-2xl font-black text-white uppercase tracking-widest">Tech Haven</h1>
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

        <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-8 custom-scrollbar">
          {/* AI Subscription */}
          <div>
            <h2 className="text-sm font-black text-zinc-500 uppercase tracking-widest mb-4">Software & AI</h2>
            <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-2xl p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-cyan-500/20 rounded-xl flex items-center justify-center">
                  <Zap size={24} className="text-cyan-400" />
                </div>
                <div>
                  <div className="text-white font-black text-lg">Claude Pro AI Subscription</div>
                  <div className="text-cyan-400 text-sm font-bold">+20% Produktivitas · $20/bulan</div>
                </div>
              </div>
              {hasClaudePro ? (
                <div className="flex items-center gap-2 bg-emerald-500/20 text-emerald-400 px-4 py-2 rounded-xl font-bold uppercase tracking-widest text-xs">
                  <CheckCircle2 size={16} /> Aktif
                </div>
              ) : (
                <button onClick={handleBuyClaudePro} disabled={stats.money < 20}
                  className="bg-cyan-500 text-black px-6 py-3 rounded-xl font-black uppercase tracking-widest hover:bg-cyan-400 disabled:opacity-50 transition-colors text-sm">
                  Subscribe
                </button>
              )}
            </div>
          </div>

          {/* Hardware */}
          <div>
            <h2 className="text-sm font-black text-zinc-500 uppercase tracking-widest mb-4">Hardware & Perangkat</h2>
            <div className="grid grid-cols-2 gap-4">
              {allItems.map(item => (
                <AssetCard
                  key={item.id}
                  item={item}
                  owned={personalAssets.find(a => a.id === item.id)}
                  onBuy={() => handleBuy(item)}
                  onRepair={() => handleRepair(item)}
                  onSell={() => handleSell(item)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
