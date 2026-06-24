"use client";

/**
 * DialogScene — the locked visual novel layout.
 *
 * This is the ONE source of truth for how all in-game dialogs look:
 * portrait positions, chat bubble, typewriter text, choice buttons,
 * consequence flash animations, speaker label, mood chip.
 *
 * NpcDialogOverlay (and any future location-specific overlays) should
 * render <DialogScene> and pass their background + runtime data.
 * Never duplicate this layout elsewhere.
 *
 * ┌─────────────────────────────────────────┐
 * │  [NPC info chip]           [Mood chip]  │  ← header
 * │                                         │
 * │  [player portrait]  [npc portrait]      │  ← full-height
 * │                                         │
 * │  [choice 1] [choice 2]                  │  ← choice row (when active)
 * │  ┌──────────────────────────────────┐   │
 * │  │ Speaker • Emotion                │   │  ← bubble
 * │  │ Dialog text with typewriter...   │   │
 * │  │                       Continue → │   │
 * │  └──────────────────────────────────┘   │
 * └─────────────────────────────────────────┘
 */

import { ReactNode } from "react";
import {
  DialogChoice, ConsequenceFlash,
  MOOD_EMOJI, MOOD_COLOR, NpcMoodState,
} from "@/types/dialog";

export const DIALOG_STICKER_FILTER =
  "drop-shadow(0px 0px 0px rgba(255,255,255,1)) " +
  "drop-shadow(0px 0px 2px rgba(255,255,255,1)) " +
  "drop-shadow(0px 0px 4px rgba(255,255,255,1)) " +
  "drop-shadow(0px 0px 6px rgba(255,255,255,0.5))";

export const DIALOG_TYPEWRITER_MS = 28;

// ─── Sub-types ────────────────────────────────────────────────────────────────

export interface DialogScenePortrait {
  src: string;
  name: string;
  active: boolean;       // true = full opacity, false = dimmed (0.3)
  flip?: boolean;        // true = mirror horizontally (used for player on left)
  onError?: () => void;
}

export interface DialogSceneHeader {
  name: string;
  role?: string;
  relationshipPoints?: number;
  currentConcern?: string;
  moodEmoji: string;
  moodColor: string;
  currentMood: NpcMoodState;
}

export interface DialogSceneNode {
  speakerLabel: string;  // resolved display name ("Ryan Chen" or "You")
  isNarrator: boolean;
  displayedText: string;
  typing: boolean;
  emotion?: NpcMoodState;
  choices?: DialogChoice[];
  hasNext: boolean;
  isEnd: boolean;
}

// ─── DialogScene ──────────────────────────────────────────────────────────────

interface DialogSceneProps {
  /** Path to background image. Falls back to a dark overlay if undefined. */
  backgroundSrc?: string;
  header: DialogSceneHeader;
  left: DialogScenePortrait;   // player portrait, always on the left
  right: DialogScenePortrait;  // NPC portrait, always on the right
  node: DialogSceneNode;
  flashes: ConsequenceFlash[];
  onAdvance: () => void;
  onChoice: (choice: DialogChoice) => void;
  evaluateChoiceCondition: (choice: DialogChoice) => boolean;
  /** Optional extra overlay content (e.g. a close button during debug) */
  children?: ReactNode;
}

export default function DialogScene({
  backgroundSrc,
  header,
  left,
  right,
  node,
  flashes,
  onAdvance,
  onChoice,
  evaluateChoiceCondition,
  children,
}: DialogSceneProps) {
  const hasChoices = !node.typing && !!node.choices && node.choices.length > 0;
  const hasNext    = !node.typing && (node.hasNext || node.isEnd) && !node.choices;

  const moodColor  = MOOD_COLOR[node.emotion ?? 'neutral'] ?? 'text-zinc-400';
  const moodEmoji  = MOOD_EMOJI[node.emotion ?? 'neutral'] ?? '😐';
  const curMoodColor = MOOD_COLOR[header.currentMood] ?? 'text-zinc-400';

  return (
    <div className="fixed inset-0 z-[85] pointer-events-auto overflow-hidden bg-black flex items-center justify-center">

      {/* ── Background ── */}
      {backgroundSrc && (
        <img
          src={backgroundSrc}
          alt=""
          className="absolute inset-0 w-full h-full object-cover blur-md opacity-50 scale-105 pointer-events-none"
          aria-hidden
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/70 pointer-events-none" />

      {/* ── Header: NPC info + mood chip ── */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-start z-20 pointer-events-none">
        <div className="bg-black/65 backdrop-blur-md border border-white/10 p-4 rounded-2xl shadow-xl">
          <div className="text-[9px] text-zinc-500 font-black uppercase tracking-widest mb-1">
            Conversation
          </div>
          <div className="text-white font-black text-lg">{header.name}</div>
          {header.role && (
            <div className="text-zinc-400 text-xs mt-0.5 capitalize">{header.role}</div>
          )}
          <div className="flex items-center gap-1.5 mt-2">
            <span className={`text-[10px] font-bold ${header.moodColor}`}>{header.moodEmoji}</span>
            {header.relationshipPoints !== undefined && (
              <span className="text-[9px] text-zinc-500">
                Relationship: <span className="text-white font-bold">{header.relationshipPoints}</span>
              </span>
            )}
            {header.currentConcern && (
              <span className="text-[8px] text-zinc-600 italic">· {header.currentConcern}</span>
            )}
          </div>
        </div>

        <div className="bg-black/65 backdrop-blur-md border border-white/10 p-3 rounded-xl shadow-xl text-center">
          <div className="text-[9px] text-zinc-500 font-black uppercase mb-1">Mood</div>
          <div className={`text-base font-black ${curMoodColor}`}>
            {MOOD_EMOJI[header.currentMood] ?? '😐'}
          </div>
          <div className="text-[8px] text-zinc-600 mt-0.5 capitalize">{header.currentMood}</div>
        </div>
      </div>

      {/* ── NPC Portrait (right) ── */}
      <img
        src={right.src}
        alt={right.name}
        onError={right.onError}
        className="absolute object-contain object-bottom z-0 pointer-events-none"
        style={{
          bottom: '-65%', left: '80%', height: '150%',
          opacity: right.active ? 1 : 0.35,
          transform: `translateX(-50%)${right.flip ? ' scaleX(-1)' : ''}`,
          transition: 'opacity 0.35s',
          filter: DIALOG_STICKER_FILTER,
        }}
        draggable={false}
      />

      {/* ── Player Portrait (left) ── */}
      <img
        src={left.src}
        alt={left.name}
        onError={left.onError}
        className="absolute object-contain object-bottom z-0 pointer-events-none"
        style={{
          bottom: '-65%', left: '20%', height: '150%',
          opacity: left.active ? 1 : 0.3,
          transform: `translateX(-50%)${left.flip !== false ? ' scaleX(-1)' : ''}`,
          transition: 'opacity 0.35s',
          filter: DIALOG_STICKER_FILTER,
        }}
        draggable={false}
      />

      {/* ── Dialog area (choices + bubble) ── */}
      <div className="absolute z-10 flex flex-col items-center w-full px-6" style={{ bottom: '32px' }}>

        {/* Choices */}
        {hasChoices && (
          <div className="w-full max-w-[1000px] grid grid-cols-1 gap-2 mb-3">
            {node.choices!.map((choice, idx) => {
              const condPass = evaluateChoiceCondition(choice);
              const visible  = !choice.condition || condPass || choice.showIfFailed;
              if (!visible) return null;

              return (
                <button
                  key={choice.id}
                  disabled={!condPass}
                  onClick={() => condPass && onChoice(choice)}
                  className={`group w-full text-left rounded-2xl px-6 py-4 border-2 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.4)]
                    ${!condPass
                      ? 'opacity-35 cursor-not-allowed border-white/5 bg-black/60'
                      : 'hover:border-amber-500/50 hover:-translate-y-0.5 cursor-pointer border-white/10 hover:border-white/20'
                    }`}
                  style={{ background: '#18180f' }}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-white/10 text-[9px] font-black text-zinc-400 flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <div className={`font-bold text-[14px] leading-snug ${condPass ? 'text-white' : 'text-zinc-600'}`}>
                        {choice.text}
                      </div>
                      {choice.subtext && (
                        <div className={`text-[10px] mt-1 italic ${condPass ? 'text-amber-400/70' : 'text-zinc-700'}`}>
                          {choice.subtext}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Dialog bubble */}
        <div
          className={`relative rounded-[36px] px-10 py-8 shadow-[0_12px_48px_rgba(0,0,0,0.55)] border-4 border-[#e5dec9] w-full max-w-[1000px] ${hasChoices ? '' : 'cursor-pointer'}`}
          style={{ background: '#f0ead8', minHeight: '130px' }}
          onClick={!hasChoices ? onAdvance : undefined}
        >
          {/* Speaker label */}
          <div className="mb-3 flex items-center gap-2">
            {node.isNarrator ? (
              <span className="text-[10px] font-black text-zinc-500 italic uppercase tracking-widest">Narrator</span>
            ) : (
              <>
                <span className="bg-[#18180f] text-[#f0ead8] text-[12px] font-black px-3 py-1 rounded-full tracking-wide shadow">
                  {node.speakerLabel}
                </span>
                {node.emotion && (
                  <span className={`text-[11px] font-bold ${moodColor}`}>
                    {moodEmoji} {node.emotion}
                  </span>
                )}
              </>
            )}
          </div>

          {/* Dialog text */}
          <p
            className={`text-[#18180f] text-[20px] leading-relaxed font-bold whitespace-pre-line ${node.isNarrator ? 'italic text-zinc-600' : ''}`}
            style={{ minHeight: '56px' }}
          >
            {node.displayedText}
            {node.typing && (
              <span className="inline-block w-[3px] h-6 bg-zinc-500 ml-1 align-middle animate-pulse" />
            )}
          </p>

          {/* Continue prompt */}
          {hasNext && (
            <div className="flex justify-end mt-4">
              <span className="text-[11px] font-black text-zinc-500 uppercase tracking-widest animate-pulse">
                {node.isEnd ? 'Close ✕' : 'Continue →'}
              </span>
            </div>
          )}

          {/* Tap to skip */}
          {node.typing && (
            <div className="absolute bottom-4 right-6 text-[9px] text-zinc-400 uppercase tracking-widest opacity-50">
              Tap to skip
            </div>
          )}
        </div>
      </div>

      {/* ── Consequence flash animations ── */}
      <div className="absolute bottom-[260px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none z-30">
        {flashes.map(flash => (
          <div
            key={flash.id}
            className={`text-sm font-black ${flash.color} animate-bounce drop-shadow-lg`}
            style={{ textShadow: '0 0 12px currentColor' }}
          >
            {flash.label}
          </div>
        ))}
      </div>

      {/* ── Optional extra children (e.g. dev tools) ── */}
      {children}
    </div>
  );
}
