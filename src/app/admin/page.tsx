"use client";

import { usePrivy } from "@privy-io/react-auth";
import { Users, Zap, AlertTriangle, Newspaper } from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const { user } = usePrivy();

  return (
    <div className="p-10 max-w-5xl mx-auto animate-fade-in-up">
      <div className="mb-10">
        <h1 className="text-3xl font-black text-white mb-2">Welcome Back, Creator</h1>
        <p className="text-zinc-500">You are logged in as <span className="text-blue-400 font-mono">{user?.email?.address || user?.wallet?.address}</span></p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <Link href="/admin/npc" className="group bg-zinc-900 border border-white/5 hover:border-amber-500/50 p-8 rounded-3xl transition-all hover:bg-zinc-800">
          <div className="bg-amber-500/20 text-amber-500 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <Users size={24} />
          </div>
          <h2 className="text-xl font-black text-white mb-2">NPC Maker</h2>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Create new non-playable characters to inhabit the world. Define their personalities, relationships, and the dialogue they will say.
          </p>
        </Link>

        <Link href="/admin/events" className="group bg-zinc-900 border border-white/5 hover:border-rose-500/50 p-8 rounded-3xl transition-all hover:bg-zinc-800">
          <div className="bg-rose-500/20 text-rose-500 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <Zap size={24} />
          </div>
          <h2 className="text-xl font-black text-white mb-2">Event Maker</h2>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Draft new narrative events. Set up the trigger conditions, the choices players will have to make, and the consequences.
          </p>
        </Link>
        <Link href="/admin/news" className="group bg-zinc-900 border border-white/5 hover:border-emerald-500/50 p-8 rounded-3xl transition-all hover:bg-zinc-800">
          <div className="bg-emerald-500/20 text-emerald-500 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <Newspaper size={24} />
          </div>
          <h2 className="text-xl font-black text-white mb-2">News Maker</h2>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Post real-time news events that directly affect project revenue, asset prices, NPC moods, and player costs. Effects activate with a 1-day delay.
          </p>
        </Link>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-6 flex items-start gap-4">
        <AlertTriangle className="text-blue-400 shrink-0 mt-1" size={20} />
        <div>
          <h3 className="text-blue-400 font-bold uppercase tracking-widest text-xs mb-2">How CMS Works in MVP</h3>
          <p className="text-zinc-400 text-sm leading-relaxed">
            Currently, these tools will generate raw JSON code. You will need to click "Copy JSON" and paste the contents directly into your local database files (e.g., <code className="bg-black/30 px-1 py-0.5 rounded text-blue-300">src/data/npcs.json</code>). In the future phases, this will directly sync to Supabase.
          </p>
        </div>
      </div>
    </div>
  );
}
