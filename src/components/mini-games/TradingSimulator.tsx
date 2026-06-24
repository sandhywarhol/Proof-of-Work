"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { usePlayerStore } from "@/store/playerStore";
import { useActivityStore } from "@/store/activityStore";
import { useLocationStore } from "@/store/locationStore";
import { useWorldStore } from "@/store/worldStore";
import marketAssetsData from "@/data/market-assets.json";
import { X, TrendingUp, TrendingDown, Zap, AlertCircle } from "lucide-react";

/* ── Types ── */
interface MarketAsset {
  id: string;
  ticker: string;
  name: string;
  category: string;
  basePrice: number;
  volatility: number;
  color: string;
}

interface Trade {
  type: "buy" | "sell";
  assetId: string;
  ticker: string;
  amount: number;    // USD spent/received
  units: number;
  price: number;
  ts: number;
}

/* ── Location XP bonus ── */
const LOCATION_BONUS: Record<string, number> = {
  loc_home: 1.0,   loc_bed: 1.0,
  loc_workspace: 1.1, loc_coworking: 1.15,
  loc_cafe: 1.05,  loc_food_street: 1.0,
  loc_web3_hub: 1.15, loc_crypto_exchange: 1.25,
  loc_gym: 1.0,    loc_market: 1.05,
  loc_park: 1.0,   loc_game_center: 1.0,
};

/* ── World-trend price bias for an asset ── */
function getTrendBias(asset: MarketAsset, trends: { industry: string; modifiers: { assetPriceImpact?: number } }[]): number {
  let bias = 0;
  trends.forEach(t => {
    const impact = t.modifiers.assetPriceImpact ?? 0;
    if (asset.category === "Crypto" && ["Web3", "DeFi", "AI"].includes(t.industry)) bias += impact;
    if (asset.category === "Stock" && t.industry === "AI") bias += impact * 0.6;
  });
  return Math.max(-0.25, Math.min(0.25, bias));
}

/* ── Format helpers ── */
const fmt = (n: number) =>
  n >= 1000 ? `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}` :
  n >= 1    ? `$${n.toFixed(2)}` : `$${n.toFixed(4)}`;

const fmtPnl = (n: number) =>
  (n >= 0 ? "+" : "") + (Math.abs(n) >= 1000
    ? `$${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 0 })}`
    : `$${Math.abs(n).toFixed(2)}`);

const fmtSec = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/* ── SVG Line Chart ── */
function PriceChart({ data, color, isUp }: { data: number[]; color: string; isUp: boolean }) {
  if (data.length < 2) return <div className="flex-1 flex items-center justify-center text-zinc-700 text-xs">Collecting data…</div>;

  const W = 300; const H = 100;
  const min = Math.min(...data) * 0.997;
  const max = Math.max(...data) * 1.003;
  const range = max - min || 1;

  const pts = data.map((p, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((p - min) / range) * H;
    return `${x},${y}`;
  });

  const lineD = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p}`).join(" ");
  const fillD = lineD + ` L${W},${H} L0,${H} Z`;
  const lineColor = isUp ? "#34d399" : "#f87171";
  const gradId = `grad-${color.replace("#", "")}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={lineColor} stopOpacity="0.25" />
          <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fillD} fill={`url(#${gradId})`} />
      <path d={lineD} stroke={lineColor} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
      {/* Current price dot */}
      <circle
        cx={W}
        cy={H - ((data[data.length - 1] - min) / range) * H}
        r="3"
        fill={lineColor}
      />
    </svg>
  );
}

/* ── Main Component ── */
export default function TradingSimulator() {
  const { activeMiniGame, closeMiniGame } = useActivityStore();
  const { stats, portfolio, marketPrices, priceHistory: storedHistory,
          buyAssetAtPrice, sellAssetAtPrice, updateMarketPrices,
          gainSkillXp, modifyEnergy } = usePlayerStore();
  const { currentLocationId } = useLocationStore();
  const { industryTrends } = useWorldStore();

  const assets = marketAssetsData as MarketAsset[];

  const [selectedId, setSelectedId]     = useState(assets[0].id);
  const [sessionPrices, setSessionPrices] = useState<Record<string, number>>({});
  const [tickHistory, setTickHistory]   = useState<Record<string, number[]>>({});
  const [orderInput, setOrderInput]     = useState("");
  const [orderMode, setOrderMode]       = useState<"buy" | "sell">("buy");
  const [trades, setTrades]             = useState<Trade[]>([]);
  const [timeLeft, setTimeLeft]         = useState(300); // 5 min
  const [phase, setPhase]               = useState<"active" | "ended">("active");
  const [sessionXp, setSessionXp]       = useState(0);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  /* Snapshot wealth at session start — captured once on mount */
  const startRef = useRef<{ money: number; portfolioSnap: Record<string, { units: number; price: number }> } | null>(null);

  const locationBonus = LOCATION_BONUS[currentLocationId] ?? 1.0;
  const investingLevel = usePlayerStore.getState().skills["sk_investing"]?.level ?? 0;

  /* ── Init session ── */
  useEffect(() => {
    if (activeMiniGame !== "trading") return;
    const initPrices = Object.fromEntries(assets.map(a => [a.id, marketPrices[a.id] ?? a.basePrice]));
    setSessionPrices(initPrices);

    const initHistory = Object.fromEntries(
      assets.map(a => [a.id, [...(storedHistory[a.id] ?? [a.basePrice]).slice(-12)]])
    );
    setTickHistory(initHistory);

    startRef.current = {
      money: stats.money,
      portfolioSnap: Object.fromEntries(
        Object.entries(portfolio).map(([id, h]) => [id, { units: h.units, price: initPrices[id] ?? 0 }])
      ),
    };

    modifyEnergy(-10); // session entry cost
    setPhase("active");
    setTimeLeft(300);
    setTrades([]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMiniGame]);

  /* ── Price simulation tick (every 3 s) ── */
  useEffect(() => {
    if (phase !== "active") return;
    const id = setInterval(() => {
      setSessionPrices(prev => {
        const next = { ...prev };
        assets.forEach(asset => {
          const bias  = getTrendBias(asset, industryTrends);
          const drift = (Math.random() - 0.5 + bias * 0.3) * asset.volatility * 0.28;
          next[asset.id] = Math.max(0.0001, (prev[asset.id] ?? asset.basePrice) * (1 + drift));
        });
        setTickHistory(h => {
          const nh = { ...h };
          assets.forEach(a => {
            nh[a.id] = [...(h[a.id] ?? []).slice(-49), next[a.id]];
          });
          return nh;
        });
        return next;
      });
    }, 3000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, industryTrends]);

  /* ── Countdown timer ── */
  useEffect(() => {
    if (phase !== "active") return;
    const id = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { endSession(); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  /* ── Calculate total P&L ── */
  const calcPnL = useCallback(() => {
    if (!startRef.current) return 0;
    const { money: startMoney, portfolioSnap } = startRef.current;

    const startPortfolioVal = Object.values(portfolioSnap)
      .reduce((s, { units, price }) => s + units * price, 0);
    const startTotal = startMoney + startPortfolioVal;

    const currentPortfolioVal = Object.entries(portfolio)
      .reduce((s, [id, h]) => s + h.units * (sessionPrices[id] ?? 0), 0);
    const currentTotal = stats.money + currentPortfolioVal;

    return currentTotal - startTotal;
  }, [portfolio, sessionPrices, stats.money]);

  /* ── End session ── */
  const endSession = useCallback(() => {
    if (phase === "ended") return;
    setPhase("ended");

    const pnl = calcPnL();
    const base     = 20;
    const profitXp = pnl > 0 ? Math.min(60, Math.floor(pnl / 50)) : Math.min(15, trades.length * 4);
    const tradeXp  = Math.min(20, trades.length * 3);
    const xp = Math.round((base + profitXp + tradeXp) * locationBonus);
    setSessionXp(xp);
    gainSkillXp("sk_investing", xp);
    // Money reward: profit is already tracked via real market buys/sells, so only XP here
    // (trading gains flow through buyAssetAtPrice/sellAssetAtPrice — not double-counted)

    // Persist final session prices to the game world
    updateMarketPrices(sessionPrices);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, calcPnL, trades.length, locationBonus, sessionPrices]);

  /* ── Order execution ── */
  const executeOrder = () => {
    const asset = assets.find(a => a.id === selectedId)!;
    const livePrice = sessionPrices[selectedId] ?? asset.basePrice;
    const raw = parseFloat(orderInput);
    if (isNaN(raw) || raw <= 0) { feedback("Enter a valid amount"); return; }

    if (orderMode === "buy") {
      if (raw > stats.money) { feedback("Not enough cash"); return; }
      const units = raw / livePrice;
      buyAssetAtPrice(selectedId, raw, livePrice);
      setTrades(t => [...t, { type: "buy", assetId: selectedId, ticker: asset.ticker, amount: raw, units, price: livePrice, ts: Date.now() }]);
      feedback(`Bought ${units.toFixed(4)} ${asset.ticker}`);
    } else {
      const holding = portfolio[selectedId];
      const units = raw; // sell by unit count
      if (!holding || holding.units < units || units <= 0) { feedback("Not enough units"); return; }
      const proceeds = units * livePrice;
      sellAssetAtPrice(selectedId, units, livePrice);
      setTrades(t => [...t, { type: "sell", assetId: selectedId, ticker: asset.ticker, amount: proceeds, units, price: livePrice, ts: Date.now() }]);
      feedback(`Sold ${units.toFixed(4)} ${asset.ticker} for ${fmt(proceeds)}`);
    }
    setOrderInput("");
  };

  const feedback = (msg: string) => {
    setOrderFeedback(msg);
    setTimeout(() => setOrderFeedback(null), 2500);
  };

  if (activeMiniGame !== "trading") return null;

  const selectedAsset  = assets.find(a => a.id === selectedId)!;
  const livePrice      = sessionPrices[selectedId] ?? selectedAsset.basePrice;
  const chartData      = tickHistory[selectedId] ?? [livePrice];
  const firstPrice     = chartData[0] ?? livePrice;
  const pct24          = ((livePrice - firstPrice) / firstPrice) * 100;
  const isUp           = pct24 >= 0;
  const pnl            = calcPnL();
  const holding        = portfolio[selectedId];
  const holdingValue   = holding ? holding.units * livePrice : 0;

  /* Skill-gated hint */
  let hint: string | null = null;
  if (investingLevel >= 7) {
    const trend = industryTrends.find(t =>
      (selectedAsset.category === "Crypto" && ["Web3","DeFi"].includes(t.industry)) ||
      (selectedAsset.category === "Stock"  && t.industry === "AI")
    );
    if (trend) hint = `${trend.industry}: ${trend.state}`;
  } else if (investingLevel >= 5) {
    const support = (livePrice * 0.97).toFixed(livePrice >= 10 ? 2 : 4);
    hint = `Support ~$${support}`;
  } else if (investingLevel >= 3) {
    hint = isUp ? "Momentum: Bullish" : "Momentum: Bearish";
  }

  /* ═══════ SESSION END SCREEN ═══════ */
  if (phase === "ended") {
    const won = pnl >= 0;
    return (
      <div className="absolute inset-0 z-[8] pointer-events-none overflow-hidden">
        <div
          className="absolute bg-black/80 backdrop-blur-md flex flex-col items-center justify-center pointer-events-auto"
          style={{ top: 95, left: 90, right: 320, bottom: 90 }}
        >
          <div className="text-center max-w-xs">
            <div className="text-5xl mb-4">{won ? "📈" : "📉"}</div>
            <div className="text-[10px] font-black text-zinc-500 tracking-[0.25em] uppercase mb-1">Session Complete</div>
            <div className="text-2xl font-black text-white mb-1">
              {fmtPnl(pnl)}
              <span className="text-sm text-zinc-500 font-normal ml-1">
                ({pnl >= 0 ? "+" : ""}{startRef.current
                  ? ((pnl / Math.max(1, startRef.current.money + Object.values(startRef.current.portfolioSnap).reduce((s, {units, price}) => s + units * price, 0))) * 100).toFixed(1)
                  : "0"
                }%)
              </span>
            </div>
            <div className="text-zinc-500 text-sm mb-6">
              {trades.length} trade{trades.length !== 1 ? "s" : ""} executed
            </div>

            <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl px-6 py-4 mb-6">
              <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1">XP Earned</div>
              <div className="text-3xl font-black text-violet-300">+{sessionXp}</div>
              <div className="text-[10px] text-zinc-500 mt-0.5">sk_investing · {locationBonus > 1 ? `${locationBonus}× location bonus` : "base rate"}</div>
            </div>

            {!won && (
              <div className="text-[11px] text-zinc-600 mb-4 leading-relaxed">
                Lesson: {pct24 < -5 ? "Sharp drop — sometimes staying in cash is the move." :
                          "Small loss — refine your entry timing."}
              </div>
            )}

            <button
              onClick={closeMiniGame}
              className="bg-white text-black font-black text-sm px-8 py-3 rounded-xl hover:bg-zinc-100 transition-all"
            >
              Continue →
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ═══════ ACTIVE TRADING UI ═══════ */
  return (
    <div className="absolute inset-0 z-[8] pointer-events-none overflow-hidden">
      <div
        className="absolute bg-black/80 backdrop-blur-md flex flex-col pointer-events-auto"
        style={{ top: 95, left: 90, right: 320, bottom: 90 }}
      >

        {/* ── HEADER ── */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-white font-black text-sm tracking-wide">Trading Terminal</span>
            <span className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">Live Simulation</span>
          </div>
          <div className="flex items-center gap-4">
            {/* Timer */}
            <div className={`text-sm font-black tabular-nums ${timeLeft < 60 ? "text-red-400 animate-pulse" : "text-white"}`}>
              ⏱ {fmtSec(timeLeft)}
            </div>
            {/* Cash */}
            <div className="text-emerald-400 font-black text-sm">{fmt(stats.money)}</div>
            {/* Location bonus */}
            {locationBonus > 1 && (
              <span className="text-[9px] font-black text-amber-400/70 bg-amber-500/10 border border-amber-500/15 px-2 py-0.5 rounded-full">
                {((locationBonus - 1) * 100).toFixed(0)}% XP bonus
              </span>
            )}
            <button
              onClick={endSession}
              className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-amber-500/10 border border-white/[0.08] hover:border-amber-400/25 text-zinc-400 hover:text-amber-300 rounded-lg px-3 py-1.5 transition-all text-[11px] font-black"
            >
              <X size={12} /> End
            </button>
          </div>
        </div>

        {/* ── MAIN BODY ── */}
        <div className="flex flex-1 overflow-hidden min-h-0">

          {/* ── LEFT: Asset List ── */}
          <div className="w-32 shrink-0 border-r border-white/[0.05] overflow-y-auto flex flex-col py-1">
            {assets.map(asset => {
              const p     = sessionPrices[asset.id] ?? asset.basePrice;
              const hist  = tickHistory[asset.id] ?? [p];
              const first = hist[0] ?? p;
              const dp    = ((p - first) / first) * 100;
              const up    = dp >= 0;
              const isSelected = asset.id === selectedId;

              return (
                <button
                  key={asset.id}
                  onClick={() => setSelectedId(asset.id)}
                  className={`flex flex-col px-3 py-2.5 text-left transition-all hover:bg-white/[0.04] ${isSelected ? "bg-white/[0.07] border-r-2 border-emerald-400" : ""}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[11px] font-black text-white">{asset.ticker}</span>
                    <span className={`text-[9px] font-bold ${up ? "text-emerald-400" : "text-red-400"}`}>
                      {up ? "▲" : "▼"}{Math.abs(dp).toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-[9px] text-zinc-600 truncate">{asset.name}</div>
                  <div className="text-[10px] text-zinc-400 font-bold mt-0.5">
                    {p >= 1000
                      ? `$${p.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
                      : p >= 1 ? `$${p.toFixed(2)}` : `$${p.toFixed(4)}`}
                  </div>
                </button>
              );
            })}
          </div>

          {/* ── CENTER: Chart + Info ── */}
          <div className="flex-1 flex flex-col min-w-0 border-r border-white/[0.05]">

            {/* Asset header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.05] shrink-0">
              <div>
                <span className="text-white font-black text-lg">{selectedAsset.ticker}</span>
                <span className="text-zinc-500 text-xs ml-2">{selectedAsset.name}</span>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-white font-black text-xl tabular-nums">{fmt(livePrice)}</span>
                <span className={`text-sm font-bold flex items-center gap-0.5 ${isUp ? "text-emerald-400" : "text-red-400"}`}>
                  {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                  {isUp ? "+" : ""}{pct24.toFixed(2)}%
                </span>
              </div>
            </div>

            {/* Chart */}
            <div className="flex-1 px-4 pt-3 pb-2 min-h-0">
              <PriceChart data={chartData} color={selectedAsset.color} isUp={isUp} />
            </div>

            {/* Signals row */}
            <div className="px-4 pb-3 flex items-center gap-3 shrink-0">
              {/* World trend */}
              {(() => {
                const relevant = industryTrends.find(t =>
                  (selectedAsset.category === "Crypto" && ["Web3","DeFi"].includes(t.industry)) ||
                  (selectedAsset.category === "Stock"  && t.industry === "AI")
                );
                if (!relevant) return null;
                const positive = (relevant.modifiers.assetPriceImpact ?? 0) > 0;
                return (
                  <div className={`flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${positive ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-red-400 bg-red-500/10 border-red-500/20"}`}>
                    <span>🌍</span>
                    <span>{relevant.industry}: {relevant.state}</span>
                  </div>
                );
              })()}
              {/* Skill hint */}
              {hint && (
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
                  <Zap size={10} /> {hint}
                </div>
              )}
              {investingLevel < 3 && (
                <div className="text-[9px] text-zinc-700 italic">
                  Lv.3 Investing unlocks market hints
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT: Order Panel ── */}
          <div className="w-52 shrink-0 flex flex-col py-3 px-3 gap-3 overflow-y-auto">

            {/* Current position */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
              <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">Your Position</div>
              {holding ? (
                <>
                  <div className="text-white font-bold text-[13px]">
                    {holding.units >= 1 ? holding.units.toFixed(3) : holding.units.toFixed(6)} {selectedAsset.ticker}
                  </div>
                  <div className="text-zinc-400 text-[11px]">≈ {fmt(holdingValue)}</div>
                  <div className={`text-[10px] font-bold mt-1 ${holdingValue - holding.units * holding.avgCostBasis >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {fmtPnl(holdingValue - holding.units * holding.avgCostBasis)} unrealized
                  </div>
                </>
              ) : (
                <div className="text-zinc-600 text-[11px]">No position</div>
              )}
            </div>

            {/* Mode toggle */}
            <div className="flex rounded-xl overflow-hidden border border-white/[0.06]">
              <button
                onClick={() => setOrderMode("buy")}
                className={`flex-1 py-2 text-[11px] font-black transition-all ${orderMode === "buy" ? "bg-emerald-500/20 text-emerald-400" : "text-zinc-600 hover:text-zinc-400"}`}
              >
                BUY
              </button>
              <button
                onClick={() => setOrderMode("sell")}
                className={`flex-1 py-2 text-[11px] font-black transition-all ${orderMode === "sell" ? "bg-red-500/20 text-red-400" : "text-zinc-600 hover:text-zinc-400"}`}
              >
                SELL
              </button>
            </div>

            {/* Amount input */}
            <div>
              <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">
                {orderMode === "buy" ? "USD Amount" : "Units to Sell"}
              </div>
              <input
                type="number"
                value={orderInput}
                onChange={e => setOrderInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && executeOrder()}
                placeholder={orderMode === "buy" ? "e.g. 500" : "e.g. 0.01"}
                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-white text-sm font-bold placeholder-zinc-700 focus:outline-none focus:border-white/20 transition-all"
              />
              {/* Quick fill */}
              {orderMode === "buy" && (
                <div className="flex gap-1.5 mt-1.5">
                  {[100, 500, 1000].map(amt => (
                    <button
                      key={amt}
                      onClick={() => setOrderInput(String(Math.min(amt, stats.money)))}
                      className="flex-1 text-[9px] font-black text-zinc-600 hover:text-zinc-300 bg-white/[0.03] hover:bg-white/[0.06] rounded-lg py-1 transition-all"
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              )}
              {orderMode === "sell" && holding && (
                <div className="flex gap-1.5 mt-1.5">
                  {[0.25, 0.5, 1].map(frac => (
                    <button
                      key={frac}
                      onClick={() => setOrderInput((holding.units * frac).toFixed(6))}
                      className="flex-1 text-[9px] font-black text-zinc-600 hover:text-zinc-300 bg-white/[0.03] hover:bg-white/[0.06] rounded-lg py-1 transition-all"
                    >
                      {frac * 100}%
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Preview */}
            {orderInput && !isNaN(parseFloat(orderInput)) && (
              <div className="bg-white/[0.03] border border-white/[0.05] rounded-xl p-2.5 text-[10px]">
                {orderMode === "buy" ? (
                  <>
                    <div className="text-zinc-500">You get ≈ <span className="text-white font-bold">{(parseFloat(orderInput) / livePrice).toFixed(6)} {selectedAsset.ticker}</span></div>
                    <div className="text-zinc-500">@ <span className="text-zinc-300">{fmt(livePrice)}</span></div>
                  </>
                ) : (
                  <>
                    <div className="text-zinc-500">You get ≈ <span className="text-white font-bold">{fmt(parseFloat(orderInput) * livePrice)}</span></div>
                    <div className="text-zinc-500">@ <span className="text-zinc-300">{fmt(livePrice)}</span></div>
                  </>
                )}
              </div>
            )}

            {/* Execute */}
            <button
              onClick={executeOrder}
              className={`w-full py-3 rounded-xl font-black text-sm transition-all hover:opacity-90 active:scale-95 ${orderMode === "buy" ? "bg-emerald-500 text-black" : "bg-red-500 text-white"}`}
            >
              {orderMode === "buy" ? "Buy " : "Sell "}{selectedAsset.ticker}
            </button>

            {/* Feedback */}
            {orderFeedback && (
              <div className="flex items-center gap-2 bg-white/[0.05] border border-white/[0.08] rounded-xl px-3 py-2 text-[10px] text-zinc-300">
                <AlertCircle size={10} className="text-amber-400 shrink-0" />
                {orderFeedback}
              </div>
            )}

            {/* Recent trades */}
            {trades.length > 0 && (
              <div>
                <div className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-1.5">Recent</div>
                <div className="flex flex-col gap-1">
                  {[...trades].reverse().slice(0, 4).map(tr => (
                    <div key={tr.ts} className="flex items-center justify-between text-[9px]">
                      <span className={`font-black ${tr.type === "buy" ? "text-emerald-400" : "text-red-400"}`}>
                        {tr.type.toUpperCase()} {tr.ticker}
                      </span>
                      <span className="text-zinc-500">{fmt(tr.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── FOOTER: Session P&L ── */}
        <div className="border-t border-white/[0.05] px-4 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-5">
            <div>
              <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Session P&L</div>
              <div className={`text-base font-black tabular-nums ${pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {fmtPnl(pnl)}
              </div>
            </div>
            <div>
              <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Trades</div>
              <div className="text-base font-black text-white">{trades.length}</div>
            </div>
            <div>
              <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Est. XP</div>
              <div className="text-base font-black text-violet-400">
                ~{Math.round((20 + Math.min(60, Math.max(0, pnl / 50)) + Math.min(20, trades.length * 3)) * locationBonus)}
              </div>
            </div>
          </div>
          <button
            onClick={endSession}
            className="text-zinc-600 hover:text-white text-[10px] font-black uppercase tracking-widest border border-white/[0.06] hover:border-white/20 px-3 py-1.5 rounded-lg transition-all"
          >
            End Session
          </button>
        </div>
      </div>
    </div>
  );
}
