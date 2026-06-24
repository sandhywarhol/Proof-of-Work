"use client";

import { useState } from "react";
import { Check, Copy, Zap, Plus, Trash2 } from "lucide-react";
import { GameEvent, EventChoice } from "@/types/events";

export default function EventMaker() {
  const [event, setEvent] = useState<Partial<GameEvent>>({
    id: "evt_xxx",
    type: "unique",
    category: "Career",
    rarity: "Common",
    impactTier: "Minor",
    title: { en: "", id: "" },
    description: { en: "", id: "" },
    imageUrl: "/images/events/default.jpg",
    triggerRequirements: {},
    choices: []
  });

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(event, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const addChoice = () => {
    const newChoice: EventChoice = {
      id: `choice_${(event.choices?.length || 0) + 1}`,
      text: { en: "Choice Text", id: "Teks Pilihan" },
      consequences: {
        money: 0,
        energy: -10,
        happiness: 5,
        stress: 0
      }
    };
    setEvent(prev => ({
      ...prev,
      choices: [...(prev.choices || []), newChoice]
    }));
  };

  const removeChoice = (index: number) => {
    setEvent(prev => {
      const newChoices = [...(prev.choices || [])];
      newChoices.splice(index, 1);
      return { ...prev, choices: newChoices };
    });
  };

  const updateChoiceText = (index: number, lang: 'en'|'id', text: string) => {
    setEvent(prev => {
      const newChoices = [...(prev.choices || [])];
      newChoices[index].text[lang] = text;
      return { ...prev, choices: newChoices };
    });
  };

  const updateChoiceConsequence = (index: number, key: string, value: number) => {
    setEvent(prev => {
      const newChoices = [...(prev.choices || [])];
      (newChoices[index].consequences as any)[key] = value;
      return { ...prev, choices: newChoices };
    });
  };

  return (
    <div className="p-10 max-w-7xl mx-auto flex gap-10">
      
      {/* Editor Form */}
      <div className="flex-1 overflow-y-auto">
        <h1 className="text-3xl font-black text-white mb-8 flex items-center gap-3">
          <Zap className="text-rose-500" /> Event Maker
        </h1>

        <div className="space-y-8">
          {/* Metadata */}
          <div className="bg-zinc-900 p-6 rounded-2xl border border-white/5 space-y-4">
            <h2 className="text-rose-500 font-bold uppercase tracking-widest text-xs mb-4">Metadata</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Event ID</label>
                <input 
                  type="text" 
                  value={event.id} 
                  onChange={e => setEvent({...event, id: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Category</label>
                <select 
                  value={event.category} 
                  onChange={e => setEvent({...event, category: e.target.value as any})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-rose-500 appearance-none"
                >
                  {['Career', 'Project', 'Relationship', 'Health', 'Finance', 'Web3', 'AI', 'Moral', 'Random'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Rarity</label>
                <select 
                  value={event.rarity} 
                  onChange={e => setEvent({...event, rarity: e.target.value as any})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-rose-500 appearance-none"
                >
                  {['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Impact Tier</label>
                <select 
                  value={event.impactTier} 
                  onChange={e => setEvent({...event, impactTier: e.target.value as any})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-rose-500 appearance-none"
                >
                  {['Minor', 'Major', 'Life-changing'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="bg-zinc-900 p-6 rounded-2xl border border-white/5 space-y-4">
            <h2 className="text-rose-500 font-bold uppercase tracking-widest text-xs mb-4">Content</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Title (EN)</label>
                <input 
                  type="text" 
                  value={event.title?.en} 
                  onChange={e => setEvent({...event, title: {...event.title!, en: e.target.value}})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Title (ID)</label>
                <input 
                  type="text" 
                  value={event.title?.id} 
                  onChange={e => setEvent({...event, title: {...event.title!, id: e.target.value}})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Description (EN)</label>
                <textarea 
                  value={event.description?.en} 
                  onChange={e => setEvent({...event, description: {...event.description!, en: e.target.value}})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-rose-500 min-h-[100px]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 mb-2">Description (ID)</label>
                <textarea 
                  value={event.description?.id} 
                  onChange={e => setEvent({...event, description: {...event.description!, id: e.target.value}})}
                  className="w-full bg-black border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-rose-500 min-h-[100px]"
                />
              </div>
            </div>
          </div>

          {/* Choices */}
          <div className="bg-zinc-900 p-6 rounded-2xl border border-white/5 space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-rose-500 font-bold uppercase tracking-widest text-xs">Choices</h2>
              <button onClick={addChoice} className="bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors">
                <Plus size={14} /> Add Choice
              </button>
            </div>
            
            <div className="space-y-4">
              {event.choices?.map((choice, i) => (
                <div key={i} className="bg-black/50 border border-white/5 rounded-xl p-4">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-zinc-500 text-xs font-bold">Choice #{i + 1} ({choice.id})</span>
                    <button onClick={() => removeChoice(i)} className="text-red-500 hover:text-red-400 p-1">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 mb-2">Text (EN)</label>
                      <input 
                        type="text" 
                        value={choice.text.en} 
                        onChange={e => updateChoiceText(i, 'en', e.target.value)}
                        className="w-full bg-black border border-white/10 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-rose-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 mb-2">Text (ID)</label>
                      <input 
                        type="text" 
                        value={choice.text.id} 
                        onChange={e => updateChoiceText(i, 'id', e.target.value)}
                        className="w-full bg-black border border-white/10 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-rose-500 text-sm"
                      />
                    </div>
                  </div>

                  <label className="block text-xs font-bold text-zinc-500 mb-2">Consequences</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['money', 'energy', 'happiness', 'stress'].map(stat => (
                      <div key={stat}>
                        <span className="text-[10px] uppercase text-zinc-600 block mb-1">{stat}</span>
                        <input 
                          type="number" 
                          value={(choice.consequences as any)[stat] || 0} 
                          onChange={e => updateChoiceConsequence(i, stat, parseInt(e.target.value))}
                          className="w-full bg-black border border-white/10 rounded-lg px-3 py-1 text-white focus:outline-none focus:border-rose-500 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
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
              className="flex items-center gap-2 text-rose-500 hover:text-rose-400 text-xs font-bold uppercase tracking-wider transition-colors"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
          <div className="p-6 overflow-y-auto flex-1 font-mono text-xs text-emerald-400">
            <pre className="whitespace-pre-wrap break-all">
              {JSON.stringify(event, null, 2)},
            </pre>
          </div>
        </div>
      </div>

    </div>
  );
}
