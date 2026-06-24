"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePlayerStore } from "@/store/playerStore";
import { BackgroundSkill, DreamType, Gender, PlayerIdentity, PlayerBackground } from "@/store/playerStore";
import { Play, ArrowRight, UserPlus, LogIn, LogOut } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import LoadingScreen from "@/components/LoadingScreen";

export default function MainMenu() {
  const router = useRouter();
  const { startNewLife } = usePlayerStore();
  const { login, logout, authenticated, ready, user } = usePrivy();
  
  const [view, setView] = useState<'menu' | 'character_creation'>('menu');
  const [showLoading, setShowLoading] = useState(false);
  
  // Character Creation Form
  const [name, setName] = useState("");
  const [age, setAge] = useState(22);
  const [gender, setGender] = useState<Gender>("Male");
  const [skill, setSkill] = useState<BackgroundSkill>("None");
  const [dream, setDream] = useState<DreamType>("Financial Freedom");

  const handleLoadingComplete = () => {
    router.push("/dashboard");
  };

  const handleStartGame = () => {
    if (!name) return;

    const identity: PlayerIdentity = {
      name,
      age,
      gender,
      avatarUrl: "/images/Default Character/Default Avatar.png",
      characterUrl: "/images/Default Character/Default character.svg"
    };

    const background: PlayerBackground = {
      startingSkill: skill,
      dream: dream
    };

    startNewLife(identity, background);
    setShowLoading(true);
  };

  const handleContinue = () => {
    setShowLoading(true);
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans overflow-hidden relative">
      {/* Background Graphic */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-black to-orange-900/20 z-0"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none z-0"></div>

      {view === 'menu' && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-8">
          <div className="text-center mb-16">
            <h2 className="text-blue-400 font-black tracking-[0.3em] uppercase text-sm mb-4">A Modern Life Simulation</h2>
            <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-500 mb-6">
              PROOF OF WORK
            </h1>
            <p className="text-zinc-400 text-xl font-light tracking-wide max-w-lg mx-auto">
              Your life. Your choices. Your story.
            </p>
          </div>

          <div className="flex flex-col gap-4 w-full max-w-md">
            {!authenticated ? (
              <button 
                onClick={login}
                disabled={!ready}
                className="flex items-center justify-center gap-3 bg-white text-black hover:bg-zinc-200 px-8 py-5 rounded-2xl font-black tracking-widest uppercase transition-all shadow-[0_0_40px_rgba(255,255,255,0.2)] disabled:opacity-50"
              >
                <LogIn size={20} /> Connect Wallet / Login
              </button>
            ) : (
              <>
                <div className="text-center text-sm text-zinc-400 mb-4 bg-white/5 p-3 rounded-xl">
                  Logged in as <span className="text-blue-400">{user?.wallet?.address?.slice(0,6) + '...' + user?.wallet?.address?.slice(-4) || user?.email?.address || 'User'}</span>
                  <button onClick={logout} className="ml-4 text-xs underline hover:text-white">Logout</button>
                </div>
                <button 
                  onClick={() => setView('character_creation')}
                  className="flex items-center justify-center gap-3 bg-white text-black hover:bg-zinc-200 px-8 py-5 rounded-2xl font-black tracking-widest uppercase transition-all shadow-[0_0_40px_rgba(255,255,255,0.2)]"
                >
                  <UserPlus size={20} /> Start New Life
                </button>
                <button 
                  onClick={handleContinue}
                  className="flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white px-8 py-5 rounded-2xl font-black tracking-widest uppercase transition-all"
                >
                  <Play size={20} /> Continue
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {view === 'character_creation' && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-8">
          <div className="w-full max-w-3xl bg-black/60 backdrop-blur-xl border border-white/10 p-10 rounded-3xl">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black text-white uppercase tracking-widest">Create Character</h2>
              <p className="text-zinc-500 mt-2">Define your starting point in this world.</p>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-10">
              <div className="flex flex-col gap-6">
                <div>
                  <label className="block text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">Full Name</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">Age</label>
                    <input 
                      type="number" 
                      value={age}
                      onChange={(e) => setAge(parseInt(e.target.value))}
                      min={18} max={60}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">Gender</label>
                    <select 
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none"
                    >
                      <option value="Male" className="bg-zinc-900">Male</option>
                      <option value="Female" className="bg-zinc-900">Female</option>
                      <option value="Other" className="bg-zinc-900">Other</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-6">
                <div>
                  <label className="block text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">Background Skill</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Creative', 'Technology', 'Corporate', 'None'] as BackgroundSkill[]).map(s => (
                      <button 
                        key={s}
                        onClick={() => setSkill(s)}
                        className={`py-3 px-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${skill === s ? 'bg-blue-500/20 text-blue-400 border-blue-500/50' : 'bg-black/50 text-zinc-500 border-white/5 hover:border-white/20'}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">Ultimate Dream</label>
                  <select 
                    value={dream}
                    onChange={(e) => setDream(e.target.value as DreamType)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none"
                  >
                    <option value="Become Founder" className="bg-zinc-900">Become Founder</option>
                    <option value="Financial Freedom" className="bg-zinc-900">Financial Freedom</option>
                    <option value="Become Creator" className="bg-zinc-900">Become Creator</option>
                    <option value="Help Family" className="bg-zinc-900">Help Family</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-8 border-t border-white/10">
              <button 
                onClick={() => setView('menu')}
                className="text-zinc-500 hover:text-white text-sm font-bold uppercase tracking-widest transition-colors"
              >
                Back
              </button>
              <button 
                onClick={handleStartGame}
                disabled={!name}
                className="flex items-center gap-2 bg-blue-500 text-white hover:bg-blue-400 px-8 py-4 rounded-xl text-sm font-black tracking-widest uppercase transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(59,130,246,0.4)]"
              >
                Enter The World <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
      {showLoading && (
        <LoadingScreen onComplete={handleLoadingComplete} />
      )}
    </div>
  );
}
