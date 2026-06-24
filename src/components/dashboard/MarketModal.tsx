"use client";

import { useState } from "react";
import { usePlayerStore } from "@/store/playerStore";
import { LocalizedString } from "@/types/i18n";
import { X, TrendingUp, TrendingDown, Minus, Newspaper, Wallet, BarChart2, ArrowUpRight, ArrowDownRight, DollarSign } from "lucide-react";
import marketAssetsData from "@/data/market-assets.json";
import { MarketAsset } from "@/types/economy";

interface MarketModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Tab = 'market' | 'portfolio' | 'news';

const formatPrice = (price: number): string => {
  if (price >= 1000) return `$${price.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  if (price >= 1) return `$${price.toFixed(2)}`;
  return `$${price.toFixed(4)}`;
};

// Mini Sparkline using SVG
function Sparkline({ history, color }: { history: number[]; color: string }) {
  if (!history || history.length < 2) return null;
  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = max - min || 1;
  const w = 80, h = 28;
  const pts = history.map((v, i) => {
    const x = (i / (history.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x},${y}`;
  }).join(' ');
  const isUp = history[history.length - 1] >= history[0];
  const lineColor = isUp ? '#22c55e' : '#ef4444';
  return (
    <svg width={w} height={h} style={{ overflow: 'visible' }}>
      <polyline points={pts} fill="none" stroke={lineColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function MarketModal({ isOpen, onClose }: MarketModalProps) {
  const { marketPrices, priceHistory, portfolio, stats, language, buyAsset, sellAsset } = usePlayerStore();
  const [activeTab, setActiveTab] = useState<Tab>('market');
  const [buyAmounts, setBuyAmounts] = useState<Record<string, string>>({});
  const [sellUnits, setSellUnits] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const allAssets = marketAssetsData as MarketAsset[];

  const seasonColors = {
    Bull: 'text-emerald-400 bg-emerald-500/20 border-emerald-500/30',
    Bear: 'text-red-400 bg-red-500/20 border-red-500/30',
    Sideways: 'text-zinc-400 bg-zinc-500/20 border-zinc-500/30'
  };
  const seasonIcons = {
    Bull: <TrendingUp size={14} />,
    Bear: <TrendingDown size={14} />,
    Sideways: <Minus size={14} />
  };

  const totalPortfolioValue = Object.entries(portfolio).reduce((sum, [assetId, holding]) => {
    return sum + (holding.units * (marketPrices[assetId] ?? 0));
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[1280px] h-[88vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">

        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/40 shrink-0">
          <div className="flex items-center gap-6">
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-300 tracking-[0.15em] uppercase flex items-center gap-3">
              <BarChart2 size={24} className="text-cyan-500 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
              Markets
            </h1>

            {/* Removed Season Badge for now */}

            <div className="flex bg-black/60 rounded-xl p-1 border border-white/5 ml-2">
              {(['market', 'portfolio'] as Tab[]).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-2 rounded-lg text-xs font-black tracking-widest uppercase transition-all ${activeTab === tab ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  {tab === 'portfolio' ? 'Portfolio' : 'Market'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Cash balance */}
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2">
              <DollarSign size={16} className="text-emerald-400" />
              <span className="text-emerald-300 font-black text-sm">${stats.money.toLocaleString('en-US', { maximumFractionDigits: 0 })}</span>
            </div>
            <button onClick={onClose} className="text-zinc-400 hover:text-white cursor-pointer bg-white/5 hover:bg-white/10 p-2 rounded-full border border-white/10">
              <X size={22} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-8">

          {/* MARKET TAB */}
          {activeTab === 'market' && (
            <div className="flex flex-col gap-3">
              {allAssets.map(asset => {
                const currentPrice = marketPrices[asset.id] ?? asset.basePrice;
                const history = priceHistory[asset.id] ?? [currentPrice];
                const prevPrice = history.length >= 2 ? history[history.length - 2] : currentPrice;
                const change = currentPrice - prevPrice;
                const changePct = ((change / prevPrice) * 100);
                const isUp = change >= 0;
                const buyAmt = parseFloat(buyAmounts[asset.id] || '0');

                return (
                  <div key={asset.id} className="bg-black/40 border border-white/8 hover:border-white/15 rounded-2xl p-5 flex items-center gap-6 transition-colors">
                    {/* Ticker + Name */}
                    <div className="w-32 shrink-0">
                      <div className="text-white font-black text-lg" style={{ color: asset.color }}>{asset.ticker}</div>
                      <div className="text-zinc-500 text-xs mt-0.5">{asset.name}</div>
                      <div className="text-zinc-600 text-[10px] font-bold uppercase tracking-wider mt-1">{asset.category}</div>
                    </div>

                    {/* Sparkline */}
                    <div className="w-20 shrink-0">
                      <Sparkline history={history} color={asset.color} />
                    </div>

                    {/* Price + Change */}
                    <div className="w-40 shrink-0 text-right">
                      <div className="text-white font-black text-xl">{formatPrice(currentPrice)}</div>
                      <div className={`text-sm font-bold flex items-center justify-end gap-1 mt-1 ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        {isUp ? '+' : ''}{changePct.toFixed(2)}%
                      </div>
                    </div>

                    {/* BUY */}
                    <div className="flex items-center gap-2 ml-auto">
                      <div className="flex flex-col">
                        <label className="text-zinc-600 text-[10px] font-bold uppercase tracking-wider mb-1">Buy (USD)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="$0"
                          value={buyAmounts[asset.id] || ''}
                          onChange={e => setBuyAmounts(prev => ({ ...prev, [asset.id]: e.target.value }))}
                          className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white text-sm w-28 focus:outline-none focus:border-cyan-500/50 placeholder:text-zinc-700"
                        />
                      </div>
                      <button
                        disabled={!buyAmt || buyAmt <= 0 || buyAmt > stats.money}
                        onClick={() => { buyAsset(asset.id, buyAmt); setBuyAmounts(prev => ({ ...prev, [asset.id]: '' })); }}
                        className="bg-cyan-500/20 hover:bg-cyan-500/40 border border-cyan-500/30 text-cyan-300 px-4 py-2 rounded-xl text-xs font-black tracking-widest uppercase transition-all disabled:opacity-40 disabled:cursor-not-allowed mt-5 h-[36px]"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* PORTFOLIO TAB */}
          {activeTab === 'portfolio' && (
            <div>
              {/* Total Value Header */}
              <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 rounded-2xl p-6 mb-6 flex items-center justify-between">
                <div>
                  <div className="text-zinc-400 text-xs font-black tracking-widest uppercase mb-1">Total Portfolio Value</div>
                  <div className="text-4xl font-black text-white">${totalPortfolioValue.toLocaleString('en-US', { maximumFractionDigits: 2 })}</div>
                </div>
                <Wallet size={48} className="text-cyan-500/30" strokeWidth={1} />
              </div>

              {Object.keys(portfolio).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 opacity-40">
                  <BarChart2 size={64} className="text-zinc-600 mb-6" strokeWidth={1} />
                  <h3 className="text-2xl font-light text-white tracking-[0.2em] uppercase mb-2">No Holdings</h3>
                  <p className="text-zinc-500">Go to the Market tab to buy your first asset.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {Object.entries(portfolio).map(([assetId, holding]) => {
                    const asset = allAssets.find(a => a.id === assetId);
                    if (!asset) return null;
                    const currentPrice = marketPrices[assetId] ?? asset.basePrice;
                    const currentValue = holding.units * currentPrice;
                    const costBasis = holding.units * holding.avgCostBasis;
                    const pnl = currentValue - costBasis;
                    const pnlPct = (pnl / costBasis) * 100;
                    const isProfit = pnl >= 0;
                    const sellAmt = parseFloat(sellUnits[assetId] || '0');

                    return (
                      <div key={assetId} className="bg-black/40 border border-white/8 rounded-2xl p-5 flex items-center gap-6">
                        <div className="w-32 shrink-0">
                          <div className="text-white font-black text-lg" style={{ color: asset.color }}>{asset.ticker}</div>
                          <div className="text-zinc-500 text-xs">{holding.units.toFixed(4)} units</div>
                        </div>
                        <div className="flex-1 grid grid-cols-3 gap-4">
                          <div>
                            <div className="text-zinc-600 text-[10px] uppercase tracking-wider font-bold mb-1">Current Value</div>
                            <div className="text-white font-black">{formatPrice(currentValue)}</div>
                          </div>
                          <div>
                            <div className="text-zinc-600 text-[10px] uppercase tracking-wider font-bold mb-1">Avg Cost</div>
                            <div className="text-zinc-300 font-bold">{formatPrice(holding.avgCostBasis)}</div>
                          </div>
                          <div>
                            <div className="text-zinc-600 text-[10px] uppercase tracking-wider font-bold mb-1">P&L</div>
                            <div className={`font-black text-lg ${isProfit ? 'text-emerald-400' : 'text-red-400'}`}>
                              {isProfit ? '+' : ''}{formatPrice(pnl)} <span className="text-xs">({pnlPct.toFixed(1)}%)</span>
                            </div>
                          </div>
                        </div>
                        {/* SELL */}
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex flex-col">
                            <label className="text-zinc-600 text-[10px] font-bold uppercase tracking-wider mb-1">Sell (units)</label>
                            <input
                              type="number"
                              min="0"
                              max={holding.units}
                              step="any"
                              placeholder="0"
                              value={sellUnits[assetId] || ''}
                              onChange={e => setSellUnits(prev => ({ ...prev, [assetId]: e.target.value }))}
                              className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-white text-sm w-28 focus:outline-none focus:border-red-500/50 placeholder:text-zinc-700"
                            />
                          </div>
                          <button
                            disabled={!sellAmt || sellAmt <= 0 || sellAmt > holding.units}
                            onClick={() => { sellAsset(assetId, sellAmt); setSellUnits(prev => ({ ...prev, [assetId]: '' })); }}
                            className="bg-red-500/20 hover:bg-red-500/40 border border-red-500/30 text-red-300 px-4 py-2 rounded-xl text-xs font-black tracking-widest uppercase transition-all disabled:opacity-40 disabled:cursor-not-allowed mt-5 h-[36px]"
                          >
                            Sell
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Removed News Tab (moved to standalone WorldNewsFeed) */}
        </div>
      </div>
    </div>
  );
}
