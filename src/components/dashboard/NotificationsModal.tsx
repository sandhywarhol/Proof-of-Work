"use client";

import { X, Bell } from "lucide-react";

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationsModal({ isOpen, onClose }: NotificationsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-md bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">
        <div className="flex justify-between items-center px-6 py-4 border-b border-white/10 bg-black/20">
          <h1 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-300 tracking-[0.1em] uppercase flex items-center gap-3">
            <Bell size={20} className="text-red-400" />
            Notifications
          </h1>
          <button onClick={onClose} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors">
            <X size={16} className="text-white" />
          </button>
        </div>
        <div className="p-6 flex flex-col gap-3">
          <div className="bg-white/[0.03] border border-white/[0.05] p-3 rounded-xl">
            <div className="text-xs text-white font-bold">Welcome back!</div>
            <div className="text-[10px] text-zinc-400 mt-1">There are new opportunities waiting on the board.</div>
          </div>
          <div className="bg-white/[0.03] border border-white/[0.05] p-3 rounded-xl">
            <div className="text-xs text-white font-bold">Market Alert</div>
            <div className="text-[10px] text-zinc-400 mt-1">BTC price has seen a significant change today.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
