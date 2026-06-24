"use client";

import { useState } from "react";
import { Check, Copy, UserPlus } from "lucide-react";
import { NPCDefinition } from "@/types/npc";

export default function NPCMaker() {
  const [npc, setNpc] = useState<Partial<NPCDefinition>>({
    id: "npc_xxx",
    name: "",
    archetype: "Colleague",
    avatarUrl: "/images/Default Character/Default Avatar.png",
    characterUrl: "/images/Default Character/Default character.svg",
    personality: [],
    needs: [],
    baseTrust: 10,
    baseRespect: 10,
    baseAffinity: 10,
    baseInfluence: 10,
    dialogues: []
  });

  const [dialogueInput, setDialogueInput] = useState("");
  const [traitInput, setTraitInput] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(npc, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const addDialogue = () => {
    if (!dialogueInput) return;
    setNpc((prev: Partial<NPCDefinition>) => ({
      ...prev,
      dialogues: [...(prev.dialogues || []), dialogueInput]
    }));
    setDialogueInput("");
  };

  const addTrait = () => {
    if (!traitInput) return;
    setNpc((prev: Partial<NPCDefinition>) => ({
      ...prev,
      personality: [...(prev.personality || []), traitInput]
    }));
    setTraitInput("");
  };

  return (
    <div className="p-10 max-w-7xl mx-auto flex gap-10">
      
      {/* Editor Form */}
      <div className="flex-1 overflow-y-auto">
        <h1 className="text-3xl font-black text-white mb-8 flex items-center gap-3">
          <UserPlus className="text-amber-500" /> NPC Maker
        </h1>

        <div className="space-y-8">
          {/* Identity */}
          <div className="bg-zinc-900 p-6 rounded-2xl border border-white/5 space-y-4">
            <h2 className="text-amber-500 font-bold uppercase tracking-widest text-xs mb-4">Identity</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">ID (e.g., npc_010)</label>
                <input 
                  type="text" 
                  value={npc.id} 
                  onChange={e => setNpc({...npc, id: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Name</label>
                <input 
                  type="text" 
                  value={npc.name} 
                  onChange={e => setNpc({...npc, name: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Archetype</label>
                <input 
                  type="text" 
                  value={npc.archetype} 
                  onChange={e => setNpc({...npc, archetype: e.target.value as any})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="bg-zinc-900 p-6 rounded-2xl border border-white/5 space-y-4">
            <h2 className="text-amber-500 font-bold uppercase tracking-widest text-xs mb-4">Starting Stats</h2>
            <div className="grid grid-cols-4 gap-4">
              {(['Trust', 'Respect', 'Affinity', 'Influence'] as const).map((stat: string) => (
                <div key={stat}>
                  <label className="block text-xs font-bold text-zinc-500 mb-2">{stat}</label>
                  <input 
                    type="number" 
                    value={(npc as any)[`base${stat}`]} 
                    onChange={e => setNpc({...npc, [`base${stat}`]: parseInt(e.target.value)})}
                    className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Personality & Dialogues */}
          <div className="bg-zinc-900 p-6 rounded-2xl border border-white/5 space-y-4">
            <h2 className="text-amber-500 font-bold uppercase tracking-widest text-xs mb-4">Traits & Dialogue</h2>
            
            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-2">Personality Traits</label>
              <div className="flex gap-2 mb-2">
                <input 
                  type="text" 
                  value={traitInput}
                  onChange={e => setTraitInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addTrait()}
                  placeholder="e.g. Ambitious"
                  className="flex-1 bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                />
                <button onClick={addTrait} className="bg-amber-500 text-black px-4 rounded-lg font-bold">+</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {npc.personality?.map((t: string, i: number) => (
                  <span key={i} className="bg-white/10 text-zinc-300 px-3 py-1 rounded-full text-xs">{t}</span>
                ))}
              </div>
            </div>

            <div className="pt-4">
              <label className="block text-xs font-bold text-zinc-500 mb-2">Dialogue Lines</label>
              <div className="flex gap-2 mb-2">
                <input 
                  type="text" 
                  value={dialogueInput}
                  onChange={e => setDialogueInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addDialogue()}
                  placeholder="Type what they usually say..."
                  className="flex-1 bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                />
                <button onClick={addDialogue} className="bg-amber-500 text-black px-4 rounded-lg font-bold">+</button>
              </div>
              <div className="space-y-2">
                {npc.dialogues?.map((d: string, i: number) => (
                  <div key={i} className="bg-black border border-white/5 p-3 rounded-lg text-sm text-zinc-400">"{d}"</div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* JSON Output Preview */}
      <div className="w-[400px] flex flex-col">
        <div className="bg-zinc-900 rounded-2xl border border-white/5 flex-1 flex flex-col overflow-hidden">
          <div className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-black/50">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">JSON Output</h3>
            <button 
              onClick={handleCopy}
              className="flex items-center gap-2 text-amber-500 hover:text-amber-400 text-xs font-bold uppercase tracking-wider transition-colors"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
          <div className="p-6 overflow-y-auto flex-1 font-mono text-xs text-emerald-400">
            <pre className="whitespace-pre-wrap break-all">
              {JSON.stringify(npc, null, 2)},
            </pre>
          </div>
        </div>
      </div>

    </div>
  );
}
