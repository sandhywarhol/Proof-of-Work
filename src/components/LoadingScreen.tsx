"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LoadingScreenProps {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  const finish = useCallback(() => {
    setFading(true);
    setTimeout(onComplete, 500);
  }, [onComplete]);

  useEffect(() => {
    let raf: ReturnType<typeof setTimeout>;
    let current = 0;

    const tick = () => {
      // Quick to 80%, then slow crawl to 100%
      const boost = current < 80 ? Math.random() * 12 + 4 : Math.random() * 3 + 0.5;
      current = Math.min(current + boost, 100);
      setProgress(current);

      if (current >= 100) {
        finish();
        return;
      }

      const delay = current < 80 ? 80 : 220;
      raf = setTimeout(tick, delay);
    };

    raf = setTimeout(tick, 300);
    return () => clearTimeout(raf);
  }, [finish]);

  return (
    <AnimatePresence>
      <motion.div
        key="loading"
        initial={{ opacity: 1 }}
        animate={{ opacity: fading ? 0 : 1 }}
        transition={{ duration: 0.5 }}
        className="fixed inset-0 z-[9999] select-none"
      >
        {/* Background image */}
        <img
          src="/images/Background/loading screen.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />

        {/* Subtle dark vignette so UI elements are readable */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />

        {/* ── POW Logo – top left ── */}
        <div className="absolute top-8 left-8 z-10 flex items-start gap-3">
          {/* Compass rose mark */}
          <svg
            viewBox="0 0 48 48"
            className="w-12 h-12 mt-1 drop-shadow-lg"
            fill="white"
          >
            {/* Cardinal spikes */}
            <polygon points="24,2 26.5,21.5 24,24 21.5,21.5" />
            <polygon points="46,24 26.5,26.5 24,24 26.5,21.5" />
            <polygon points="24,46 21.5,26.5 24,24 26.5,26.5" />
            <polygon points="2,24 21.5,21.5 24,24 21.5,26.5" />
            {/* Intercardinal spikes (lighter) */}
            <polygon points="39,9 26.5,21.5 24,24 21.5,21.5" opacity="0.5" />
            <polygon points="39,39 26.5,26.5 24,24 26.5,21.5" opacity="0.5" />
            <polygon points="9,39 21.5,26.5 24,24 26.5,26.5" opacity="0.5" />
            <polygon points="9,9 21.5,21.5 24,24 21.5,26.5" opacity="0.5" />
          </svg>

          {/* Text lockup */}
          <div className="flex flex-col leading-none">
            <span
              className="text-white font-black tracking-[0.15em] drop-shadow-lg"
              style={{ fontSize: "2.8rem", lineHeight: 1 }}
            >
              POW
            </span>
            <span className="text-white/70 text-[9px] tracking-[0.35em] uppercase mt-1 drop-shadow">
              · Proof of Work ·
            </span>
            <span className="text-white/70 text-[9px] tracking-[0.45em] uppercase drop-shadow">
              : Legacy :
            </span>
          </div>
        </div>

        {/* ── Loading bar – bottom center ── */}
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-3 w-72">
          {/* Compass star icon */}
          <svg viewBox="0 0 24 24" className="w-5 h-5 text-white/60" fill="currentColor">
            <polygon points="12,1 13.8,10.2 23,12 13.8,13.8 12,23 10.2,13.8 1,12 10.2,10.2" />
          </svg>

          {/* Track */}
          <div className="w-full h-[2px] bg-white/25 rounded-full overflow-hidden">
            {/* Fill */}
            <motion.div
              className="h-full rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, rgba(255,255,255,0.6) 0%, rgba(255,255,255,1) 100%)",
              }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.12, ease: "linear" }}
            />
          </div>

          {/* Label */}
          <p className="text-white/50 text-[10px] tracking-[0.55em] uppercase font-light">
            Loading...
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
