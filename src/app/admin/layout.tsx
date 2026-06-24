"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Database, LayoutDashboard, Users, Zap, Menu, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, ready, authenticated } = usePrivy();
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  // Authorized Admin Accounts (Email or Wallet Address)
  const adminAccounts = [
    "gressandhyrangga@gmail.com",
    "FwHtKFZY6jRqhtczE7Nkwq7pkR7fb3vWq6YqYSYtGcMv" // User's Phantom Wallet
  ]; 
  
  useEffect(() => {
    if (ready) {
      if (!authenticated) {
        setIsAuthorized(false);
      } else {
        const userIdentifier = user?.email?.address || user?.wallet?.address;
        if (userIdentifier && adminAccounts.includes(userIdentifier)) {
          setIsAuthorized(true);
        } else {
          setIsAuthorized(false);
        }
      }
    }
  }, [ready, authenticated, user]);

  if (!ready || isAuthorized === null) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-zinc-500"><Loader2 className="animate-spin" size={48} /></div>;
  }

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-8">
        <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-6 rounded-2xl max-w-md text-center">
          <Zap size={48} className="mx-auto mb-4 opacity-50" />
          <h1 className="text-xl font-black uppercase tracking-widest mb-2">Access Denied</h1>
          <p className="text-sm opacity-80 mb-6">Your account is not authorized to access the world control panel.</p>
          <button 
            onClick={() => router.push('/')}
            className="bg-red-500 hover:bg-red-600 text-black px-6 py-3 rounded-xl font-bold uppercase tracking-wider transition-colors w-full"
          >
            Return to Reality
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-300 flex font-sans overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 bg-zinc-900 border-r border-white/5 flex flex-col">
        <div className="h-20 flex items-center px-6 border-b border-white/5">
          <h1 className="font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 uppercase tracking-widest text-sm">World Control</h1>
        </div>
        
        <div className="flex-1 overflow-y-auto py-6 flex flex-col gap-2 px-4">
          <Link href="/admin" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors ${pathname === '/admin' ? 'bg-blue-500/20 text-blue-400' : 'hover:bg-white/5 text-zinc-500 hover:text-white'}`}>
            <LayoutDashboard size={16} /> Dashboard
          </Link>
          <div className="text-[10px] font-black text-zinc-700 uppercase tracking-widest px-4 mt-6 mb-2">Content Makers</div>
          <Link href="/admin/npc" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors ${pathname === '/admin/npc' ? 'bg-amber-500/20 text-amber-400' : 'hover:bg-white/5 text-zinc-500 hover:text-white'}`}>
            <Users size={16} /> NPC Maker
          </Link>
          <Link href="/admin/events" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors ${pathname === '/admin/events' ? 'bg-rose-500/20 text-rose-400' : 'hover:bg-white/5 text-zinc-500 hover:text-white'}`}>
            <Zap size={16} /> Event Maker
          </Link>
          
          <div className="text-[10px] font-black text-zinc-700 uppercase tracking-widest px-4 mt-6 mb-2">Database</div>
          <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wider text-zinc-500 hover:bg-emerald-500/10 hover:text-emerald-400 transition-colors">
            <Database size={16} /> Supabase
          </a>
        </div>

        <div className="p-4 border-t border-white/5">
          <button 
            onClick={() => router.push('/')}
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wider text-zinc-500 hover:bg-white/5 hover:text-white transition-colors w-full"
          >
            <ArrowLeft size={16} /> Back to Game
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
