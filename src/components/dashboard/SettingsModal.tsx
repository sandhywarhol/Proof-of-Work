"use client";

import { X, Settings } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-md bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">
        <div className="flex justify-between items-center px-6 py-4 border-b border-white/10 bg-black/20">
          <h1 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-zinc-300 to-white tracking-[0.1em] uppercase flex items-center gap-3">
            <Settings size={20} className="text-zinc-400" />
            Settings
          </h1>
          <button onClick={onClose} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors">
            <X size={16} className="text-white" />
          </button>
        </div>
        <div className="p-6 text-center text-zinc-400">
          Settings configuration coming soon.
        </div>
      </div>
    </div>
  );
}
