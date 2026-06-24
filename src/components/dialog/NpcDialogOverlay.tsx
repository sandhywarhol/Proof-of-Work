"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useDialogStore, applyConsequences, evaluateCondition } from "@/store/dialogStore";
import { usePlayerStore } from "@/store/playerStore";
import { useNpcWorkerStore } from "@/store/npcWorkerStore";
import { DIALOG_TREE_MAP } from "@/data/dialogs";
import {
  DialogTree, DialogNode, DialogChoice, ConsequenceFlash,
  MOOD_EMOJI, MOOD_COLOR,
} from "@/types/dialog";
import { NPC_WORKERS } from "@/types/hiring";
import DialogScene, { DIALOG_TYPEWRITER_MS } from "./DialogScene";

let flashCounter = 0;
function nextFlashId() { return `flash_${++flashCounter}`; }

// ─── Consequence flash label builder ─────────────────────────────────────────

function buildFlashLabels(consequences: NonNullable<DialogChoice['consequences']>): ConsequenceFlash[] {
  return consequences.flatMap(c => {
    switch (c.type) {
      case 'modifyRelationship':
        return c.delta ? [{ id: nextFlashId(), label: `${c.delta > 0 ? '+' : ''}${c.delta} Relationship`, color: c.delta > 0 ? 'text-rose-400' : 'text-zinc-500' }] : [];
      case 'gainSkillXp':
        return c.delta && c.skillId ? [{ id: nextFlashId(), label: `+${c.delta} XP ${c.skillId.replace('sk_', '').replace(/_/g, ' ')}`, color: 'text-cyan-400' }] : [];
      case 'unlockSecret':
        return [{ id: nextFlashId(), label: '🔓 Secret Unlocked!', color: 'text-amber-400' }];
      case 'modifyPlayerMoney':
        return c.delta ? [{ id: nextFlashId(), label: `${c.delta > 0 ? '+' : ''}$${Math.abs(c.delta)}`, color: c.delta > 0 ? 'text-emerald-400' : 'text-red-400' }] : [];
      case 'modifyNpcLoyalty':
        return c.delta ? [{ id: nextFlashId(), label: `${c.delta > 0 ? '+' : ''}${c.delta} Loyalty`, color: c.delta > 0 ? 'text-indigo-400' : 'text-zinc-500' }] : [];
      case 'setMood':
        return c.value ? [{ id: nextFlashId(), label: `Mood → ${String(c.value)}`, color: 'text-purple-400' }] : [];
      default:
        return [];
    }
  });
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function NpcDialogOverlay() {
  const { activeDialog, selectChoice, advanceNode, dismissDialog } = useDialogStore();
  const { identity, day } = usePlayerStore();
  const npcWorkerStore = useNpcWorkerStore();

  const [mounted, setMounted] = useState(false);
  const [displayed, setDisplayed] = useState('');
  const [typing, setTyping] = useState(false);
  const [flashes, setFlashes] = useState<ConsequenceFlash[]>([]);
  const [npcErr, setNpcErr] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { setMounted(true); }, []);

  // On dialog open or node change: apply on-show consequences
  useEffect(() => {
    if (!activeDialog || !mounted) return;
    const tree = DIALOG_TREE_MAP[activeDialog.treeId];
    if (!tree) return;

    if (!activeDialog.currentNodeId) {
      useDialogStore.setState(s => ({
        activeDialog: s.activeDialog
          ? { ...s.activeDialog, currentNodeId: tree.entryNodeId }
          : null,
      }));
      return;
    }

    const node = tree.nodes[activeDialog.currentNodeId];
    if (node?.onShowConsequences && !activeDialog.visitedNodes.includes(node.id)) {
      applyConsequences(node.onShowConsequences, activeDialog.npcId, day);
    }
  }, [activeDialog?.treeId, activeDialog?.currentNodeId, mounted, day]);

  // Start next pending dialog 400ms after overlay clears
  useEffect(() => {
    if (!activeDialog && mounted) {
      const t = setTimeout(() => {
        useDialogStore.getState().startNextDialog();
      }, 400);
      return () => clearTimeout(t);
    }
  }, [activeDialog, mounted]);

  // Typewriter effect
  const fullText = useRef('');
  useEffect(() => {
    if (!activeDialog || !mounted) return;
    const tree = DIALOG_TREE_MAP[activeDialog.treeId];
    if (!tree || !activeDialog.currentNodeId) return;
    const node = tree.nodes[activeDialog.currentNodeId];
    if (!node) return;

    const npcDef = NPC_WORKERS.find(n => n.id === activeDialog.npcId);
    const text = node.text
      .replace(/\{playerName\}/g, identity?.name || 'Player')
      .replace(/\{npcName\}/g, npcDef?.name ?? 'NPC');

    fullText.current = text;
    setDisplayed('');
    setTyping(true);

    if (timerRef.current) clearTimeout(timerRef.current);
    let i = 0;
    function tick() {
      i++;
      setDisplayed(fullText.current.slice(0, i));
      if (i < fullText.current.length) {
        timerRef.current = setTimeout(tick, DIALOG_TYPEWRITER_MS);
      } else {
        setTyping(false);
      }
    }
    timerRef.current = setTimeout(tick, DIALOG_TYPEWRITER_MS);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [activeDialog?.currentNodeId, activeDialog?.treeId, mounted, identity?.name, activeDialog?.npcId]);

  const skipTyping = useCallback(() => {
    if (typing) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setDisplayed(fullText.current);
      setTyping(false);
    }
  }, [typing]);

  const addFlashes = useCallback((newFlashes: ConsequenceFlash[]) => {
    if (newFlashes.length === 0) return;
    setFlashes(f => [...f, ...newFlashes]);
    setTimeout(() => {
      setFlashes(f => f.filter(x => !newFlashes.find(n => n.id === x.id)));
    }, 2200);
  }, []);

  const handleChoice = useCallback((choice: DialogChoice, tree: DialogTree) => {
    if (!activeDialog || !tree) return;
    addFlashes(buildFlashLabels(choice.consequences ?? []));
    selectChoice(choice.id, tree);
  }, [activeDialog, selectChoice, addFlashes]);

  const handleAdvance = useCallback(() => {
    if (!activeDialog) return;
    if (typing) { skipTyping(); return; }
    const tree = DIALOG_TREE_MAP[activeDialog.treeId];
    if (!tree) return;
    const node = tree.nodes[activeDialog.currentNodeId];
    if (!node) return;
    if (node.isEnd) { dismissDialog(); return; }
    if (node.next) { advanceNode(tree); return; }
  }, [activeDialog, typing, skipTyping, advanceNode, dismissDialog]);

  if (!mounted) return null;
  if (!activeDialog || !activeDialog.currentNodeId) return null;

  const tree = DIALOG_TREE_MAP[activeDialog.treeId];
  if (!tree) return null;

  const node: DialogNode = tree.nodes[activeDialog.currentNodeId];
  if (!node) return null;

  const npcDef  = NPC_WORKERS.find(n => n.id === activeDialog.npcId);
  const npcState = npcWorkerStore.getState(activeDialog.npcId);
  const moodEmoji = MOOD_EMOJI[node.emotion ?? 'neutral'] ?? '😐';
  const moodColor = MOOD_COLOR[node.emotion ?? 'neutral'] ?? 'text-zinc-400';

  const playerSrc = identity?.characterUrl || '/images/Default Character/Default character.svg';
  const npcSrc    = npcErr
    ? '/images/Default Character/Default character.svg'
    : (npcDef?.imagePath ?? '/images/Default Character/Default character.svg');

  return createPortal(
    <DialogScene
      backgroundSrc="/images/Background/pitch room.png"
      header={{
        name: npcDef?.name ?? 'Unknown',
        role: npcDef?.specialization?.replace(/_/g, ' '),
        relationshipPoints: npcState.relationshipPoints,
        currentConcern: npcState.emotionalState.currentConcern,
        moodEmoji,
        moodColor,
        currentMood: npcState.emotionalState.mood as import('@/types/dialog').NpcMoodState,
      }}
      left={{
        src: playerSrc,
        name: identity?.name ?? 'Player',
        active: node.speaker === 'player',
        flip: true,
      }}
      right={{
        src: npcSrc,
        name: npcDef?.name ?? 'NPC',
        active: node.speaker === 'npc',
        onError: () => setNpcErr(true),
      }}
      node={{
        speakerLabel: node.speaker === 'npc' ? (npcDef?.name ?? 'NPC') : (identity?.name ?? 'You'),
        isNarrator: node.speaker === 'narrator',
        displayedText: displayed,
        typing,
        emotion: node.emotion,
        choices: node.choices,
        hasNext: !!(node.next || node.isEnd),
        isEnd: !!node.isEnd,
      }}
      flashes={flashes}
      onAdvance={handleAdvance}
      onChoice={(choice) => handleChoice(choice, tree)}
      evaluateChoiceCondition={(choice) =>
        !choice.condition || evaluateCondition(choice.condition, activeDialog.npcId, day)
      }
    />,
    document.body
  );
}
