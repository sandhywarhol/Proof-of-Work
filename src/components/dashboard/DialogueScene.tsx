"use client";

import { useEffect, useRef, useState } from "react";
import { useEncounterStore } from "@/store/encounterStore";
import { usePlayerStore } from "@/store/playerStore";
import { useQuestStore } from "@/store/questStore";
import { SupportedLanguage } from "@/types/i18n";

const TYPEWRITER_MS = 35;

const playSfx = (src: string, vol = 0.55) => {
  if (typeof window === "undefined") return;
  try { const a = new Audio(src); a.volume = vol; a.play().catch(() => {}); } catch {}
};

const resolve = (raw: string, name: string) => raw.replace(/\{playerName\}/g, name);

const STICKER_FILTER = "drop-shadow(2px 0 0 white) drop-shadow(-2px 0 0 white) drop-shadow(0 2px 0 white) drop-shadow(0 -2px 0 white) drop-shadow(0 15px 25px rgba(0,0,0,0.6))";

export default function DialogueScene() {
  const { activeEncounter, advancePhase, chooseOption, closeEncounter } = useEncounterStore();
  const { identity, language, gainSkillXp } = usePlayerStore();

  const [displayed, setDisplayed] = useState("");
  const [typing,    setTyping]    = useState(false);
  const timer   = useRef<NodeJS.Timeout | null>(null);
  const prevRef = useRef<string | null>(null);

  const [npcErr,  setNpcErr]  = useState(false);
  const [plyErr,  setPlyErr]  = useState(false);

  /* SFX on speaker switch */
  useEffect(() => {
    if (!activeEncounter) return;
    const p = activeEncounter.phase;
    if (p === prevRef.current) return;
    prevRef.current = p;
    if (p === "npc_talking" || p === "npc_response") playSfx("/audio/sfx/npc-speak.mp3");
    else if (p === "showing_choices")                playSfx("/audio/sfx/player-turn.mp3");
  }, [activeEncounter?.phase]);

  /* Typewriter */
  useEffect(() => {
    if (!activeEncounter) return;
    const { phase, encounter, chosenResponse } = activeEncounter;
    const lang = language as SupportedLanguage;
    const name = identity.name || "Player";
    let target = "";

    if (phase === "npc_talking") {
      target = resolve(encounter.opening[lang] ?? encounter.opening.en ?? "", name);
    } else if (phase === "npc_response" && chosenResponse) {
      target = resolve(chosenResponse[lang] ?? chosenResponse.en ?? "", name);
    } else if (phase === "awaiting_answer") {
      // Prevent typewriter from restarting when advancing from npc_talking to awaiting_answer
      const fullText = resolve(encounter.opening[lang] ?? encounter.opening.en ?? "", name);
      setDisplayed(fullText);
      setTyping(false);
      return;
    } else { setDisplayed(""); return; }

    setDisplayed(""); setTyping(true);
    let i = 0;
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      i++;
      setDisplayed(target.slice(0, i));
      if (i >= target.length) {
        clearInterval(timer.current!);
        setTyping(false);
        if (phase === "npc_talking") setTimeout(() => advancePhase(), 450);
      }
    }, TYPEWRITER_MS);
    return () => { if (timer.current) clearInterval(timer.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEncounter?.phase, activeEncounter?.encounter?.id]);

  useEffect(() => { setNpcErr(false); setPlyErr(false); }, [activeEncounter?.encounter?.id]);

  if (!activeEncounter) return null;

  const { encounter, npcName, npcCharacterUrl, phase, chosenConsequences } = activeEncounter;
  const lang      = (language as SupportedLanguage) ?? "en";
  const name      = identity.name || "Player";
  const npcSrc    = npcErr || !npcCharacterUrl || npcCharacterUrl.includes("Default NPC.png") ? "/images/Default Character/Default character.svg" : npcCharacterUrl;
  let playerSrc = plyErr
    ? "/images/Default Character/Default character.svg"
    : (identity.characterUrl ?? "/images/Default Character/Default character.svg");

  if (encounter.locationId === 'loc_bed') {
    playerSrc = "/images/Default Character/Default character bed.svg";
  }

  const npcTalks   = phase === "npc_talking" || phase === "awaiting_answer";
  const choices    = phase === "showing_choices";
  const npcReply   = phase === "npc_response";
  const showNpc    = npcTalks || npcReply; // Alternate: NPC only when talking or replying
  const showPlayer = choices;              // Alternate: Player only when showing choices

  const skipTyping = () => {
    if (!typing) return;
    if (timer.current) clearInterval(timer.current);
    const { encounter: enc, chosenResponse: cr } = activeEncounter;
    let full = "";
    if (npcTalks)          full = resolve(enc.opening[lang] ?? enc.opening.en ?? "", name);
    else if (npcReply && cr) full = resolve(cr[lang] ?? cr.en ?? "", name);
    setDisplayed(full); setTyping(false);
    if (phase === "npc_talking") setTimeout(() => advancePhase(), 200);
  };

  const choose = (choiceId: string) => {
    playSfx("/audio/sfx/select.mp3", 0.6);
    const c = encounter.choices.find(x => x.id === choiceId);
    if (c) chooseOption(c.response, c.consequences);
  };

  const finish = () => {
    const c = chosenConsequences;
    if (c) {
      const store = usePlayerStore.getState();
      if (c.energy) store.modifyEnergy(c.energy);
      if (c.money)  store.modifyMoney(c.money);
      const patch: Record<string, number> = {};
      if (c.reputation)   patch.reputation   = Math.max(0, Math.min(100, store.stats.reputation   + c.reputation));
      if (c.stress)       patch.stress       = Math.max(0, Math.min(100, store.stats.stress       + c.stress));
      if (c.mentalHealth) patch.mentalHealth = Math.max(0, Math.min(100, store.stats.mentalHealth + c.mentalHealth));
      if (Object.keys(patch).length) store.updateStats(patch);
      if (c.affinity || c.trust || c.respect || c.loyalty) {
        store.modifyRelationship(encounter.npcId, {
          affinity: c.affinity ?? 0, trust: c.trust ?? 0,
          respect:  c.respect  ?? 0, loyalty: c.loyalty ?? 0,
        });
      }
      c.skillXp?.forEach(({ skillId, amount }) => store.gainSkillXp(skillId, amount));
      if (c.questCategory) {
        useQuestStore.getState().completeQuestByCategory(
          c.questCategory as import("@/types/quest").QuestCategory
        );
      }
    }
    closeEncounter();
  };

  return (
    <div className="absolute inset-0 z-[5] pointer-events-none overflow-hidden">

      {/* ── NPC character ── */}
      <img
        src={npcSrc}
        alt={npcName}
        onError={() => setNpcErr(true)}
        className="absolute object-contain object-bottom z-0"
        style={{
          bottom: "-65%",
          left:   "60%",
          height: "150%",
          opacity: showNpc ? 1 : 0,
          transform: showNpc ? "translateX(-50%)" : "translateX(150%)",
          transition: "opacity 0.35s, transform 0.35s",
          pointerEvents: showNpc ? "auto" : "none",
          filter: STICKER_FILTER,
        }}
        draggable={false}
      />

      {/* ── Player character ── */}
      <img
        src={playerSrc}
        alt={name}
        onError={() => setPlyErr(true)}
        className="absolute object-contain object-bottom z-0"
        style={{
          bottom: "-65%",
          left:   "40%",
          height: "150%",
          opacity: showPlayer ? 1 : 0,
          transform: showPlayer 
            ? `translateX(-50%) ${encounter.locationId === 'loc_bed' ? 'scaleX(1)' : 'scaleX(-1)'}`
            : `translateX(-150%) ${encounter.locationId === 'loc_bed' ? 'scaleX(1)' : 'scaleX(-1)'}`,
          transition: "opacity 0.35s, transform 0.35s",
          pointerEvents: showPlayer ? "auto" : "none",
          filter: STICKER_FILTER,
        }}
        draggable={false}
      />

      {/* ═══════════════════════════════
          NPC TALKING — bubble bottom-left
          (leaves right half clear for sprite)
      ═══════════════════════════════ */}
      {npcTalks && (
        <div
          className="absolute pointer-events-auto cursor-pointer z-10 flex justify-center"
          style={{
            bottom: "75px",
            left:   "140px",
            right:  "370px",
          }}
          onClick={skipTyping}
        >
          {/* Bubble */}
          <div
            className="relative rounded-[40px] px-10 py-8 shadow-[0_12px_48px_rgba(0,0,0,0.5)] border-4 border-[#e5dec9] w-full max-w-[850px]"
            style={{ background: "#f0ead8", minHeight: "150px" }}
          >
            <p className="text-[#18180f] text-[22px] leading-relaxed font-bold whitespace-pre-line" style={{ minHeight: "64px" }}>
              {displayed}
              {typing && <span className="inline-block w-[3px] h-6 bg-zinc-600 ml-1 align-middle animate-pulse" />}
            </p>

            {phase === "awaiting_answer" && !typing && (
              <div className="flex justify-end mt-4">
                <button
                  onClick={e => { e.stopPropagation(); advancePhase(); }}
                  className="flex items-center gap-2.5 bg-[#18180f] hover:bg-emerald-500 text-[#f0ead8] hover:text-[#18180f] font-black text-[13px] tracking-[0.15em] uppercase px-6 py-3 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.15)] hover:shadow-[0_4px_20px_rgba(16,185,129,0.3)] transition-all scale-100 hover:scale-105 active:scale-95 cursor-pointer group"
                >
                  <span>Answer</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-1">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════
          CHOICES — bottom-right of game area
          player on left, choices take the right half
      ═══════════════════════════════ */}
      {choices && (
        <div
          className="absolute pointer-events-auto z-10 flex justify-center"
          style={{
            bottom: "80px",
            left:   "140px",
            right:  "370px",
          }}
        >
          <div className="w-full max-w-[850px]">
            {/* Player chip */}
            <div className="mb-1.5 ml-1">
              <span className="bg-white/20 backdrop-blur-sm text-white text-[13px] font-black px-3.5 py-1 rounded-full tracking-wide shadow">
                {name}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {encounter.choices.map(ch => {
                const txt = ch.text[lang] ?? ch.text.en;
                return (
                  <button
                    key={ch.id}
                    onClick={() => choose(ch.id)}
                    className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
                    style={{ background: "#f0ead8" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#18180f] font-bold text-[16px] leading-snug">{txt}</span>
                      <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
                    </div>
                    {ch.consequences && (
                      <div className="flex gap-2 mt-1 flex-wrap">
                        {ch.consequences.energy && (
                          <Tag color={ch.consequences.energy > 0 ? "text-yellow-600" : "text-orange-700"}>
                            {ch.consequences.energy > 0 ? "+" : ""}{ch.consequences.energy} NRG
                          </Tag>
                        )}
                        {ch.consequences.money && (
                          <Tag color={ch.consequences.money > 0 ? "text-emerald-700" : "text-red-700"}>
                            {ch.consequences.money > 0 ? "+$" : "-$"}{Math.abs(ch.consequences.money)}
                          </Tag>
                        )}
                        {(ch.consequences.affinity ?? 0) > 0 && <Tag color="text-rose-600">+{ch.consequences.affinity} Bond</Tag>}
                        {(ch.consequences.trust    ?? 0) > 0 && <Tag color="text-blue-600">+{ch.consequences.trust} Trust</Tag>}
                        {(ch.consequences.respect  ?? 0) > 0 && <Tag color="text-teal-600">+{ch.consequences.respect} Respect</Tag>}
                        {(ch.consequences.stress   ?? 0) > 0 && <Tag color="text-zinc-500">+{ch.consequences.stress} Stress</Tag>}
                        {(ch.consequences.skillXp?.length ?? 0) > 0 && (
                          <Tag color="text-violet-600">
                            +XP {ch.consequences.skillXp!.map(s => s.skillId.replace("sk_", "")).join(" · ")}
                          </Tag>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
              <button
                onClick={closeEncounter}
                className="text-white/25 hover:text-white/55 text-[10px] font-black tracking-[0.2em] uppercase text-center py-1 transition-colors"
              >
                [ignore]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════
          NPC RESPONSE — bubble bottom-right
          (both chars visible, bubble between them)
      ═══════════════════════════════ */}
      {npcReply && (
        <div
          className="absolute pointer-events-auto cursor-pointer z-10 flex justify-center"
          style={{
            bottom: "75px",
            left:   "140px",
            right:  "370px",
          }}
          onClick={skipTyping}
        >
          <div
            className="relative rounded-[40px] px-10 py-8 shadow-[0_12px_48px_rgba(0,0,0,0.5)] border-4 border-[#e5dec9] w-full max-w-[850px]"
            style={{ background: "#f0ead8", minHeight: "150px" }}
          >
            <p className="text-[#18180f] text-[22px] leading-relaxed font-bold whitespace-pre-line" style={{ minHeight: "64px" }}>
              {displayed}
              {typing && <span className="inline-block w-[3px] h-6 bg-zinc-600 ml-1 align-middle animate-pulse" />}
            </p>

            {!typing && (
              <div className="flex justify-end mt-4">
                <button
                  onClick={e => { e.stopPropagation(); finish(); }}
                  className="flex items-center gap-2.5 bg-[#18180f] hover:bg-emerald-500 text-[#f0ead8] hover:text-[#18180f] font-black text-[13px] tracking-[0.15em] uppercase px-6 py-3 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.15)] hover:shadow-[0_4px_20px_rgba(16,185,129,0.3)] transition-all scale-100 hover:scale-105 active:scale-95 cursor-pointer group"
                >
                  <span>Continue</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-1">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tap-to-skip hint */}
      {phase === "npc_talking" && (
        <div className="absolute top-[96px] right-[330px] text-white/25 text-[9px] font-black uppercase tracking-[0.2em] pointer-events-none">
          tap to skip
        </div>
      )}
    </div>
  );
}

function Tag({ children, color }: { children: React.ReactNode; color: string }) {
  return <span className={`text-[10px] font-bold ${color}`}>{children}</span>;
}
