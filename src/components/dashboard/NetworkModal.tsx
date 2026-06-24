"use client";

import { usePlayerStore } from "@/store/playerStore";
import { NPCProfile, getOverallRelationshipScore } from "@/types/npc";
import { X, Search, Shield, Award, Heart, Star, Zap, User, MessageCircle, CalendarCheck } from "lucide-react";
import npcsData from "@/data/npcs.json";
import { useState } from "react";
import { useQuestStore } from "@/store/questStore";

const allNPCs = npcsData as NPCProfile[];

interface NetworkModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NetworkModal({ isOpen, onClose }: NetworkModalProps) {
  const { relationships, language, modifyEnergy, modifyRelationship, stats } = usePlayerStore();

  const visibleNPCs = allNPCs.filter(npc => relationships[npc.id]);

  const [selectedNPC, setSelectedNPC] = useState<NPCProfile | null>(visibleNPCs.length > 0 ? visibleNPCs[0] : null);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const getLocalizedText = (textObj: any, lang: string): string => {
    if (!textObj) return "";
    return textObj[lang] || textObj.en || "";
  };

  const showMsg = (msg: string) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(null), 3000);
  };

  // Filter contacts by search query
  const filteredNPCs = visibleNPCs.filter(npc =>
    getLocalizedText(npc.name, language).toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  const currentRel = selectedNPC ? relationships[selectedNPC.id] || {
    npcId: selectedNPC.id, level: 'Stranger', trust: 0, respect: 0, affinity: 0, loyalty: 0, influence: 0
  } : null;

  const handleChat = () => {
    if (!selectedNPC) return;
    if (stats.energy < 10) { showMsg("Not enough energy to chat."); return; }
    modifyEnergy(-10);
    modifyRelationship(selectedNPC.id, { affinity: 5, trust: 2 });
    useQuestStore.getState().completeQuestByCategory('Relationship');
    showMsg(`You chatted with ${getLocalizedText(selectedNPC.name, language)}. +5 Affinity, +2 Trust (-10 Energy)`);
  };

  const handleMeeting = () => {
    if (!selectedNPC) return;
    if (stats.energy < 25) { showMsg("Not enough energy for a meeting."); return; }
    modifyEnergy(-25);
    modifyRelationship(selectedNPC.id, { trust: 8, respect: 6, loyalty: 3 });
    useQuestStore.getState().completeQuestByCategory('Relationship');
    showMsg(`Meeting with ${getLocalizedText(selectedNPC.name, language)} done. +8 Trust, +6 Respect, +3 Loyalty (-25 Energy)`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[1200px] h-[80vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">

        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/20 relative z-20">
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-rose-200 tracking-[0.2em] uppercase flex items-center gap-3 drop-shadow-md">
            <Heart size={24} className="text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
            Social <span className="font-light text-white ml-2">Network</span>
          </h1>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors cursor-pointer bg-white/5 hover:bg-white/10 p-2 rounded-full border border-white/10 shadow-inner">
            <X size={24} strokeWidth={2} />
          </button>
        </div>

        {/* Action feedback banner */}
        {actionMsg && (
          <div className="mx-8 mt-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 px-4 py-2 rounded-xl text-xs font-bold tracking-wide z-20 relative">
            {actionMsg}
          </div>
        )}

        <div className="flex flex-1 h-full overflow-hidden relative z-10">

          {/* Column 1: Contacts List */}
          <div className="w-[350px] bg-black/20 border-r border-white/10 flex flex-col z-20 backdrop-blur-md relative">
            <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent opacity-50 pointer-events-none"></div>

            <div className="p-4 border-b border-white/10 relative z-10">
              <div className="bg-black/50 border border-white/10 rounded-xl flex items-center px-4 py-2 shadow-inner">
                <Search size={16} className="text-zinc-400 mr-2" />
                <input
                  type="text"
                  placeholder="Search contacts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent border-none outline-none text-sm text-white w-full placeholder:text-zinc-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2 relative z-10">
              {filteredNPCs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 opacity-50">
                  <User size={48} className="mb-4 text-zinc-500" />
                  <p className="text-sm font-medium text-white mb-2">
                    {visibleNPCs.length === 0 ? "No Contacts Yet" : "No Results"}
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {visibleNPCs.length === 0
                      ? "Attend events, work, or explore to meet people."
                      : "Try a different name."}
                  </p>
                </div>
              ) : (
                filteredNPCs.map(npc => {
                  const rel = relationships[npc.id];
                  const score = rel ? getOverallRelationshipScore(rel) : 0;
                  const isSelected = selectedNPC?.id === npc.id;

                  return (
                    <div
                      key={npc.id}
                      onClick={() => setSelectedNPC(npc)}
                      className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all ${isSelected ? 'bg-rose-500/10 border border-rose-500/30' : 'hover:bg-white/5 border border-transparent'}`}
                    >
                      <div className="w-12 h-12 rounded-full bg-white border-2 border-white/50 flex items-center justify-center overflow-hidden shrink-0 shadow-lg">
                        <img src={npc.avatarUrl} alt={npc.id} className="w-full h-full object-cover object-top origin-top scale-[1.5]" />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-white tracking-wide">{getLocalizedText(npc.name, language)}</div>
                        <div className="text-[10px] text-rose-400/80 font-bold uppercase tracking-widest">{npc.category}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold text-white/90">{score}</div>
                        <div className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Score</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Empty state */}
          {visibleNPCs.length === 0 && !selectedNPC && (
            <div className="flex-1 flex flex-col bg-gradient-to-br from-[#0a0a1a] to-[#050510] relative items-center justify-center">
              <Shield size={100} className="text-zinc-800 mb-6" strokeWidth={0.5} />
              <h2 className="text-2xl font-light text-zinc-500 tracking-[0.2em] uppercase">Network Offline</h2>
            </div>
          )}

          {/* Selected contact panel */}
          {selectedNPC && currentRel && (
            <>
              {/* Column 2: Stats & Actions */}
              <div className="w-[450px] bg-black/10 border-r border-white/10 flex flex-col relative z-20 backdrop-blur-md shadow-[20px_0_50px_rgba(0,0,0,0.5)]">
                <div className="p-8 border-b border-white/10 bg-white/5 relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-rose-500/20 rounded-full blur-[40px] pointer-events-none"></div>
                  <div className="text-rose-400 text-[10px] font-black tracking-[0.3em] uppercase mb-2 relative z-10">{(selectedNPC as any).archetype}</div>
                  <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60 tracking-tight mb-3 drop-shadow-lg relative z-10">{getLocalizedText(selectedNPC.name, language)}</h2>
                  <div className="text-xs text-white/70 leading-relaxed font-medium relative z-10">{getLocalizedText(selectedNPC.description, language)}</div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-8 relative z-10">
                  <div>
                    <h3 className="text-[10px] font-bold text-white/50 tracking-[0.2em] uppercase mb-3">Current Status</h3>
                    <div className="bg-black/30 border border-white/10 p-4 rounded-2xl flex items-center justify-center shadow-inner">
                      <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-400 uppercase tracking-[0.2em]">{currentRel.level}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[10px] font-bold text-white/50 tracking-[0.2em] uppercase mb-4">Bond Matrix</h3>
                    <div className="space-y-5 bg-black/20 p-6 rounded-2xl border border-white/10 shadow-inner">
                      <StatBar label="Trust" value={currentRel.trust} color="bg-gradient-to-r from-blue-500 to-blue-300" icon={<Shield size={14}/>} />
                      <StatBar label="Respect" value={currentRel.respect} color="bg-gradient-to-r from-emerald-500 to-emerald-300" icon={<Award size={14}/>} />
                      <StatBar label="Affinity" value={currentRel.affinity} color="bg-gradient-to-r from-rose-500 to-rose-300" icon={<Heart size={14}/>} />
                      <StatBar label="Loyalty" value={currentRel.loyalty} color="bg-gradient-to-r from-amber-500 to-amber-300" icon={<Star size={14}/>} />
                      <StatBar label="Influence" value={currentRel.influence} color="bg-gradient-to-r from-purple-500 to-purple-300" icon={<Zap size={14}/>} />
                    </div>
                  </div>

                  {/* Actions — now wired */}
                  <div className="pb-8">
                    <h3 className="text-[10px] font-bold text-white/50 tracking-[0.2em] uppercase mb-3">Actions</h3>
                    <div className="grid gap-3">
                      <button
                        onClick={handleChat}
                        disabled={stats.energy < 10}
                        className="w-full bg-white/5 hover:bg-white/10 border border-white/20 text-white py-3.5 rounded-xl text-xs font-bold tracking-widest uppercase transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <MessageCircle size={14} /> Chat <span className="text-zinc-500 normal-case font-normal ml-1">(-10 Energy)</span>
                      </button>
                      <button
                        onClick={handleMeeting}
                        disabled={stats.energy < 25}
                        className="w-full bg-gradient-to-r from-rose-500/20 to-rose-600/20 hover:from-rose-500/30 hover:to-rose-600/30 border border-rose-500/40 text-rose-300 py-3.5 rounded-xl text-xs font-bold tracking-widest uppercase transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <CalendarCheck size={14} /> Request Meeting <span className="text-rose-500/60 normal-case font-normal ml-1">(-25 Energy)</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Column 3: Character Viewer */}
              <div className="flex-1 relative flex flex-col items-center justify-end overflow-hidden bg-gradient-to-br from-white/[0.02] to-black/40">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] bg-rose-500/10 rounded-full blur-[120px] pointer-events-none"></div>
                <div className="absolute inset-0 flex justify-center items-center pointer-events-none p-8">
                  {selectedNPC.characterUrl ? (
                    <img src={selectedNPC.characterUrl} alt="Character Model" className="w-full h-full object-contain object-bottom drop-shadow-[0_0_30px_rgba(0,0,0,0.8)] pointer-events-auto" />
                  ) : (
                    <img src={selectedNPC.avatarUrl} alt="Avatar" className="w-full h-full object-contain object-bottom drop-shadow-[0_0_30px_rgba(0,0,0,0.8)] pointer-events-auto" />
                  )}
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none z-20"></div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StatBar({ label, value, color, icon }: { label: string, value: number, color: string, icon: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs font-bold text-white uppercase tracking-wider">
        <span className="flex items-center gap-2 text-zinc-300">{icon} {label}</span>
        <span className="text-white/80">{value}/100</span>
      </div>
      <div className="h-1.5 bg-black/50 rounded-full overflow-hidden border border-white/5 shadow-inner">
        <div className={`h-full ${color}`} style={{ width: `${value}%` }}></div>
      </div>
    </div>
  );
}
