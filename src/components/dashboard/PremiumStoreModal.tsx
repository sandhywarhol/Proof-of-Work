"use client";

import { X, Star, Crown, ChevronRight, Gem, Shield, Zap } from "lucide-react";
import { usePlayerStore } from "@/store/playerStore";
import { useState } from "react";

export default function PremiumStoreModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { hasBuilderPass, purchaseBuilderPass, modifyDiamonds, stats, modifyMoney } = usePlayerStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'diamonds' | 'subscription'>('diamonds');

  if (!isOpen) return null;

  const handleBuyDiamonds = (amount: number, price: number, moneyBonus: number) => {
    setIsProcessing(true);
    // MOCK PAYMENT DELAY
    setTimeout(() => {
      modifyDiamonds(amount);
      if (moneyBonus > 0) modifyMoney(moneyBonus);
      setIsProcessing(false);
      // Optional: Add a toast notification here
      alert(`Mock Payment Successful! You bought ${amount} Diamonds and received $${moneyBonus.toLocaleString()} bonus for $${price}.`);
    }, 1500);
  };

  const handleBuyPass = () => {
    setIsProcessing(true);
    // MOCK PAYMENT DELAY
    setTimeout(() => {
      purchaseBuilderPass();
      setIsProcessing(false);
      alert("Mock Payment Successful! You are now a Builder Pass member.");
    }, 1500);
  };

  const diamondPacks = [
    { name: "Starter Pack", amount: 500, price: 4.99, bonus: "", moneyBonus: 5000 },
    { name: "Growth Pack", amount: 2500, price: 19.99, bonus: "+25% Bonus", moneyBonus: 25000 },
    { name: "Founder Pack", amount: 7000, price: 49.99, bonus: "+40% Bonus", popular: true, moneyBonus: 100000 },
    { name: "Legend Pack", amount: 15000, price: 99.99, bonus: "+50% Bonus", moneyBonus: 300000 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-auto">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className="w-[800px] max-h-[85vh] bg-zinc-950 border border-white/10 rounded-3xl flex flex-col relative overflow-hidden shadow-2xl animate-fade-in-up">
        {/* Header */}
        <div className="px-8 py-6 border-b border-white/5 flex justify-between items-center bg-black/40">
          <div className="flex items-center gap-4">
            <div className="bg-amber-500/20 p-3 rounded-xl text-amber-500">
              <StoreIcon />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white uppercase tracking-widest">Premium Store</h2>
              <p className="text-zinc-500 text-sm">Enhance your journey. No pay to win.</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-zinc-500 font-bold tracking-widest uppercase">Balance</span>
              <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
                <Gem size={14} className="fill-cyan-400" />
                {stats.diamonds?.toLocaleString('en-US') || 0}
              </div>
            </div>
            <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors bg-white/5 p-2 rounded-xl">
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/5 bg-black/20 px-8">
          <button 
            onClick={() => setActiveTab('diamonds')}
            className={`px-6 py-4 text-sm font-bold tracking-widest uppercase border-b-2 transition-colors ${activeTab === 'diamonds' ? 'border-amber-500 text-amber-500' : 'border-transparent text-zinc-500 hover:text-white'}`}
          >
            Diamond Packs
          </button>
          <button 
            onClick={() => setActiveTab('subscription')}
            className={`px-6 py-4 text-sm font-bold tracking-widest uppercase border-b-2 transition-colors ${activeTab === 'subscription' ? 'border-purple-500 text-purple-400' : 'border-transparent text-zinc-500 hover:text-white'}`}
          >
            Builder Pass
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 relative">
          
          {/* Loading Overlay for Mock Payment */}
          {isProcessing && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md z-10 flex flex-col items-center justify-center">
              <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-amber-500 font-bold tracking-widest uppercase text-sm animate-pulse">Processing Mock Payment...</p>
            </div>
          )}

          {activeTab === 'diamonds' && (
            <div>
              <div className="text-center mb-8">
                <h3 className="text-white text-xl font-bold mb-2">Acquire Diamonds</h3>
                <p className="text-zinc-400 text-sm max-w-md mx-auto">Use diamonds to discover more opportunities, recover from mistakes, and customize your life. Diamonds cannot buy stats or progress.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {diamondPacks.map((pack, i) => (
                  <div key={i} className={`bg-zinc-900 border ${pack.popular ? 'border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.1)]' : 'border-white/5'} rounded-2xl p-6 relative flex flex-col`}>
                    {pack.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-black text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                        Most Popular
                      </div>
                    )}
                    
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <div className="text-zinc-400 text-xs font-bold tracking-widest uppercase mb-1">{pack.name}</div>
                        <div className="flex items-center gap-2 text-white font-black text-2xl">
                          <Gem className="text-cyan-400 fill-cyan-400" size={20} />
                          {pack.amount.toLocaleString('en-US')}
                        </div>
                        {pack.moneyBonus > 0 && (
                          <div className="text-[10px] text-emerald-400 font-bold mt-1 uppercase tracking-wider">
                            + ${pack.moneyBonus.toLocaleString('en-US')} Cash
                          </div>
                        )}
                      </div>
                      {pack.bonus && (
                        <div className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold tracking-widest uppercase px-2 py-1 rounded">
                          {pack.bonus}
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={() => handleBuyDiamonds(pack.amount, pack.price, pack.moneyBonus)}
                      className={`mt-auto w-full py-3 rounded-xl font-bold tracking-widest uppercase text-sm transition-all flex items-center justify-center gap-2 ${pack.popular ? 'bg-amber-500 text-black hover:bg-amber-400' : 'bg-white/10 text-white hover:bg-white/20'}`}
                    >
                      Buy for ${pack.price} <ChevronRight size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'subscription' && (
            <div className="flex flex-col items-center justify-center py-6">
              <div className={`w-full max-w-md rounded-3xl border p-8 relative overflow-hidden ${hasBuilderPass ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-purple-500/50 bg-purple-500/5 shadow-[0_0_40px_rgba(168,85,247,0.1)]'}`}>
                
                {/* Background Decor */}
                <div className="absolute -right-10 -top-10 text-purple-500/10 rotate-12">
                  <Crown size={150} />
                </div>

                <div className="relative z-10 text-center mb-8">
                  <div className="inline-block bg-purple-500/20 text-purple-400 p-4 rounded-2xl mb-4">
                    <Crown size={32} />
                  </div>
                  <h3 className="text-2xl font-black text-white tracking-wide mb-2">Builder Pass</h3>
                  <p className="text-purple-300 font-bold">$4.99 <span className="text-zinc-500 text-sm font-normal">/ month</span></p>
                </div>

                <div className="space-y-4 mb-8 relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-500/20 p-1.5 rounded-lg"><Zap size={14} className="text-purple-400" /></div>
                    <span className="text-zinc-300 text-sm">+10% Skill & Project XP</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-amber-500/20 p-1.5 rounded-lg"><Star size={14} className="text-amber-400" /></div>
                    <span className="text-zinc-300 text-sm">300 Diamonds Monthly</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-500/20 p-1.5 rounded-lg"><Gem size={14} className="text-blue-400" /></div>
                    <span className="text-zinc-300 text-sm">+1 Extra Daily Opportunity</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-rose-500/20 p-1.5 rounded-lg"><Shield size={14} className="text-rose-400" /></div>
                    <span className="text-zinc-300 text-sm">Exclusive Profile Badge</span>
                  </div>
                </div>

                {hasBuilderPass ? (
                  <div className="w-full py-4 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-center font-black tracking-widest uppercase text-sm">
                    Active Member
                  </div>
                ) : (
                  <button 
                    onClick={handleBuyPass}
                    className="w-full py-4 rounded-xl bg-purple-500 text-white hover:bg-purple-400 font-black tracking-widest uppercase text-sm transition-all shadow-[0_0_20px_rgba(168,85,247,0.4)] relative z-10"
                  >
                    Subscribe Now
                  </button>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

function StoreIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
      <polyline points="9 22 9 12 15 12 15 22"></polyline>
    </svg>
  );
}
