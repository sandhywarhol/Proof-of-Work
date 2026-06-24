"use client";

import { useActivityStore } from "@/store/activityStore";

export default function StockMarketModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { setActiveMiniGame } = useActivityStore();

  if (!isOpen) return null;

  const STICKER_FILTER = "drop-shadow(2px 0 0 white) drop-shadow(-2px 0 0 white) drop-shadow(0 2px 0 white) drop-shadow(0 -2px 0 white) drop-shadow(0 15px 25px rgba(0,0,0,0.6))";

  const handleStartTrading = () => {
    setActiveMiniGame("trading");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none pb-[12vh]">
      {/* Invisible backdrop */}
      <div className="absolute inset-0 pointer-events-auto transition-opacity" onClick={onClose} />
      
      <img
        src="/images/NPC Stock Market/Stock Marketing.svg"
        alt="Stock Broker"
        className="absolute object-contain object-bottom z-0"
        style={{
          bottom: "-65%",
          left: "60%",
          height: "150%",
          opacity: 1,
          transform: "translateX(-50%)",
          pointerEvents: "auto",
          filter: STICKER_FILTER,
        }}
        draggable={false}
      />

      <div className="relative z-10 w-full max-w-[800px] mb-8 animate-fade-in-up pointer-events-auto">
        <div 
          className="relative rounded-[40px] px-10 py-8 shadow-[0_12px_48px_rgba(0,0,0,0.5)] border-4 border-[#e5dec9] w-full"
          style={{ background: "#f0ead8" }}
        >
          <div className="absolute -top-4 left-8">
            <span className="bg-[#18180f] text-[#f0ead8] text-[13px] font-black px-4 py-1.5 rounded-full tracking-wide shadow">
              Stock Broker
            </span>
          </div>

          <div className="text-[#18180f]/80 text-[18px] leading-relaxed font-medium mb-8 pr-12">
            "Welcome to the Stock Market! Ready to make some trades and conquer the market today?"
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={handleStartTrading}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">Yes, start trading!</span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
            <button
              onClick={onClose}
              className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
              style={{ background: "#f0ead8" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#18180f] font-bold text-[16px] leading-snug">Not right now (Leave)</span>
                <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
