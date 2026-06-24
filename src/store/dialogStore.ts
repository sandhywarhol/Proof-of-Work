import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DialogTree, DialogCondition, DialogConsequence,
  ActiveDialog, PendingDialog, DialogHistoryEntry,
} from '@/types/dialog';
import { useNpcWorkerStore } from './npcWorkerStore';
import { usePlayerStore } from './playerStore';

// ─── Condition Evaluator ──────────────────────────────────────────────────────

function compare(a: unknown, op: string, b: unknown): boolean {
  const na = Number(a);
  const nb = Number(b);
  switch (op) {
    case '>=': return na >= nb;
    case '<=': return na <= nb;
    case '>':  return na > nb;
    case '<':  return na < nb;
    case '==': return String(a) === String(b) || a === b;
    case '!=': return String(a) !== String(b) && a !== b;
    default:   return false;
  }
}

export function evaluateCondition(
  cond: DialogCondition,
  npcId: string,
  day: number,
): boolean {
  // Compound first
  if (cond.and && cond.and.length > 0) {
    if (!cond.and.every(c => evaluateCondition(c, npcId, day))) return false;
  }
  if (cond.or && cond.or.length > 0) {
    if (!cond.or.some(c => evaluateCondition(c, npcId, day))) return false;
  }

  const npcStore = useNpcWorkerStore.getState();
  const npcState = npcStore.getState(npcId);
  const playerState = usePlayerStore.getState();

  switch (cond.type) {
    case 'relationship':
      return compare(npcState.relationshipPoints, cond.op, cond.value);
    case 'npcMood':
      return compare(npcState.emotionalState.mood, cond.op, cond.value);
    case 'npcStress':
      return compare(npcState.emotionalState.stress, cond.op, cond.value);
    case 'npcLoyalty':
      return compare(npcState.emotionalState.loyalty, cond.op, cond.value);
    case 'npcOpenness':
      return compare(npcState.emotionalState.openness, cond.op, cond.value);
    case 'playerSkill': {
      const skill = playerState.skills[cond.skillId ?? ''];
      return compare(skill?.level ?? 0, cond.op, cond.value);
    }
    case 'playerMoney':
      return compare(playerState.stats.money, cond.op, cond.value);
    case 'playerStress':
      return compare(playerState.stats.stress, cond.op, cond.value);
    case 'playerReputation':
      return compare(playerState.stats.reputation, cond.op, cond.value);
    case 'isHired':
      return compare(npcState.isHired, cond.op, cond.value);
    case 'memoryFlag': {
      const flagVal = npcState.memoryFlags[cond.flag ?? ''];
      if (flagVal === undefined) return cond.op === '!=' ? true : false;
      return compare(flagVal, cond.op, cond.value);
    }
    case 'dayMin':
      return compare(day, '>=', cond.value);
    case 'dayMax':
      return compare(day, '<=', cond.value);
    case 'hasSecret':
      return npcState.unlockedSecrets.includes(cond.secretId ?? '');
    case 'wealthTier':
      return compare(npcState.wealthTier, cond.op, cond.value);
    default:
      return true;
  }
}

// ─── Consequence Applicator ───────────────────────────────────────────────────

export function applyConsequences(
  consequences: DialogConsequence[],
  npcId: string,
  day: number,
): void {
  const npcStore = useNpcWorkerStore.getState();
  const playerStore = usePlayerStore.getState();
  const dialogStore = useDialogStore.getState();

  for (const c of consequences) {
    switch (c.type) {
      case 'modifyRelationship':
        npcStore.modifyRelationship(npcId, c.delta ?? 0);
        break;
      case 'setMood':
        npcStore.setMood(npcId, String(c.value ?? 'neutral'));
        break;
      case 'modifyNpcStress':
        npcStore.modifyEmotionalStat(npcId, 'stress', c.delta ?? 0);
        break;
      case 'modifyNpcLoyalty':
        npcStore.modifyEmotionalStat(npcId, 'loyalty', c.delta ?? 0);
        break;
      case 'modifyNpcOpenness':
        npcStore.modifyEmotionalStat(npcId, 'openness', c.delta ?? 0);
        break;
      case 'gainSkillXp':
        if (c.skillId) playerStore.gainSkillXp(c.skillId, c.delta ?? 0);
        break;
      case 'unlockSecret':
        if (c.secretId) npcStore.unlockSecret(npcId, c.secretId, day);
        break;
      case 'setMemoryFlag':
        if (c.flag !== undefined) npcStore.setMemoryFlag(npcId, c.flag, c.value ?? true);
        break;
      case 'scheduleDialog':
        if (c.dialogId) {
          dialogStore.scheduleDialog(c.dialogId, npcId, day + (c.daysFromNow ?? 1));
        }
        break;
      case 'modifyPlayerMoney':
        playerStore.modifyMoney(c.delta ?? 0);
        break;
      case 'modifyPlayerEnergy':
        playerStore.modifyEnergy(c.delta ?? 0);
        break;
      case 'modifyPlayerStress': {
        const cur = playerStore.stats.stress;
        playerStore.updateStats({ stress: Math.max(0, Math.min(100, cur + (c.delta ?? 0))) });
        break;
      }
      case 'modifyPlayerHappiness': {
        const cur = playerStore.stats.happiness;
        playerStore.updateStats({ happiness: Math.max(0, Math.min(100, cur + (c.delta ?? 0))) });
        break;
      }
      case 'modifyNpcWealth':
        npcStore.modifyWealth(npcId, c.delta ?? 0);
        break;
      case 'npcGrantRaise': {
        const targetId = c.npcId ?? npcId;
        const npcState = npcStore.getState(targetId);
        const requested = npcState.raiseRequest?.requestedAmount ?? 0;
        const fraction = c.partial ?? 1;
        const newSalary = Math.round(
          ((npcState.currentSalary ?? 0) + requested * fraction) / 5
        ) * 5;
        npcStore.grantRaise(targetId, newSalary, day);
        playerStore.modifyMoney(0); // no cost here; salary increase applies to daily costs automatically
        break;
      }
      case 'npcDenyRaise':
        npcStore.denyRaise(c.npcId ?? npcId, day);
        break;
      case 'npcClearQuit':
        npcStore.clearQuitNotice(c.npcId ?? npcId);
        break;
    }
  }
}

// ─── Store Interface ──────────────────────────────────────────────────────────

interface DialogStoreState {
  activeDialog: ActiveDialog | null;
  pendingDialogs: PendingDialog[];
  dialogHistory: DialogHistoryEntry[];

  // Start the first pending dialog (call when no active dialog)
  startNextDialog: () => void;
  // Player selected a choice in the active dialog
  selectChoice: (choiceId: string, tree: DialogTree) => void;
  // Advance to next node (when node has 'next', no choices)
  advanceNode: (tree: DialogTree) => void;
  // Complete active dialog, save to history
  dismissDialog: () => void;

  // Schedule a dialog to fire on a specific day
  scheduleDialog: (treeId: string, npcId: string, day: number) => void;
  // Called every advanceDay — evaluates all trees, queues eligible ones
  checkAndQueueDialogs: (allTrees: DialogTree[], currentDay: number) => void;

  // Check if a manual dialog can be started right now
  canStartManualDialog: (tree: DialogTree, currentDay: number) => boolean;
  startManualDialog: (tree: DialogTree, currentDay: number) => void;
  resetDialogs: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useDialogStore = create<DialogStoreState>()(
  persist(
    (set, get) => ({
      activeDialog: null,
      pendingDialogs: [],
      dialogHistory: [],

      startNextDialog: () => {
        const { pendingDialogs, activeDialog } = get();
        if (activeDialog) return; // already in a conversation
        if (pendingDialogs.length === 0) return;
        const [next, ...rest] = pendingDialogs;
        set({
          activeDialog: {
            treeId: next.treeId,
            npcId: next.npcId,
            currentNodeId: '', // will be set to entryNodeId by UI on mount
            visitedNodes: [],
            choicesMade: {},
            startedDay: usePlayerStore.getState().day,
          },
          pendingDialogs: rest,
        });
      },

      selectChoice: (choiceId, tree) => {
        const { activeDialog } = get();
        if (!activeDialog) return;

        const node = tree.nodes[activeDialog.currentNodeId];
        if (!node?.choices) return;
        const choice = node.choices.find(c => c.id === choiceId);
        if (!choice) return;

        const day = usePlayerStore.getState().day;

        // Apply consequences
        if (choice.consequences) {
          applyConsequences(choice.consequences, activeDialog.npcId, day);
        }

        const nextNodeId = choice.next;
        const nextNode = tree.nodes[nextNodeId];

        // Apply on-show consequences of next node
        if (nextNode?.onShowConsequences) {
          applyConsequences(nextNode.onShowConsequences, activeDialog.npcId, day);
        }

        set({
          activeDialog: {
            ...activeDialog,
            currentNodeId: nextNodeId,
            visitedNodes: [...activeDialog.visitedNodes, activeDialog.currentNodeId],
            choicesMade: { ...activeDialog.choicesMade, [node.id]: choiceId },
          },
        });

        if (nextNode?.isEnd) {
          get().dismissDialog();
        }
      },

      advanceNode: (tree) => {
        const { activeDialog } = get();
        if (!activeDialog) return;

        const node = tree.nodes[activeDialog.currentNodeId];
        if (!node?.next) return;

        const nextNode = tree.nodes[node.next];
        const day = usePlayerStore.getState().day;

        if (nextNode?.onShowConsequences) {
          applyConsequences(nextNode.onShowConsequences, activeDialog.npcId, day);
        }

        set({
          activeDialog: {
            ...activeDialog,
            currentNodeId: node.next,
            visitedNodes: [...activeDialog.visitedNodes, activeDialog.currentNodeId],
          },
        });

        if (nextNode?.isEnd) {
          get().dismissDialog();
        }
      },

      dismissDialog: () => {
        const { activeDialog } = get();
        if (!activeDialog) return;

        const entry: DialogHistoryEntry = {
          treeId: activeDialog.treeId,
          npcId: activeDialog.npcId,
          completedDay: usePlayerStore.getState().day,
          choicesMade: activeDialog.choicesMade,
        };

        set(state => ({
          activeDialog: null,
          dialogHistory: [...state.dialogHistory, entry],
        }));
      },

      scheduleDialog: (treeId, npcId, day) => {
        set(state => {
          // Avoid duplicates
          const exists = state.pendingDialogs.some(p => p.treeId === treeId && p.npcId === npcId);
          if (exists) return state;
          return {
            pendingDialogs: [...state.pendingDialogs, { treeId, npcId, scheduledDay: day }],
          };
        });
      },

      checkAndQueueDialogs: (allTrees, currentDay) => {
        const { dialogHistory, pendingDialogs, activeDialog } = get();
        const npcStore = useNpcWorkerStore.getState();
        const toQueue: PendingDialog[] = [];
        const toConsumeScheduled: Array<{ npcId: string; dialogId: string }> = [];

        for (const tree of allTrees) {
          if (tree.trigger.type !== 'auto') continue;

          // Already active or pending
          if (activeDialog?.treeId === tree.id) continue;
          if (pendingDialogs.some(p => p.treeId === tree.id)) continue;

          // Repeatable (non-oneTimeOnly) trees only queue when explicitly scheduled via npcWorkerStore
          if (!tree.oneTimeOnly) {
            const npcState = npcStore.states[tree.npcId];
            if (!npcState?.scheduledDialogIds.includes(tree.id)) continue;
            toConsumeScheduled.push({ npcId: tree.npcId, dialogId: tree.id });
          } else {
            // One-time check
            const done = dialogHistory.some(h => h.treeId === tree.id);
            if (done) continue;
          }

          // Cooldown check
          if (tree.cooldownDays) {
            const lastDone = dialogHistory
              .filter(h => h.treeId === tree.id)
              .sort((a, b) => b.completedDay - a.completedDay)[0];
            if (lastDone && currentDay - lastDone.completedDay < tree.cooldownDays) continue;
          }

          // Evaluate trigger conditions
          const trigger = tree.trigger;
          if (trigger.conditions) {
            const allPass = trigger.conditions.every(c =>
              evaluateCondition(c, tree.npcId, currentDay)
            );
            if (!allPass) continue;
          }

          // Probability roll (scheduled agency trees bypass the roll — always fire)
          if (tree.oneTimeOnly && Math.random() > trigger.probabilityPerDay) continue;

          toQueue.push({ treeId: tree.id, npcId: tree.npcId, scheduledDay: currentDay });
        }

        if (toQueue.length > 0 || toConsumeScheduled.length > 0) {
          // Consume scheduled IDs so the same event doesn't double-fire
          for (const { npcId, dialogId } of toConsumeScheduled) {
            npcStore.consumeScheduledDialog(npcId, dialogId);
          }
          set(state => ({
            pendingDialogs: [...state.pendingDialogs, ...toQueue],
          }));
        }
      },

      canStartManualDialog: (tree, currentDay) => {
        if (tree.trigger.type !== 'manual') return false;
        const { dialogHistory, activeDialog, pendingDialogs } = get();
        if (activeDialog) return false;
        if (pendingDialogs.some(p => p.treeId === tree.id)) return false;
        if (tree.oneTimeOnly && dialogHistory.some(h => h.treeId === tree.id)) return false;
        if (tree.cooldownDays) {
          const last = dialogHistory
            .filter(h => h.treeId === tree.id)
            .sort((a, b) => b.completedDay - a.completedDay)[0];
          if (last && currentDay - last.completedDay < tree.cooldownDays) return false;
        }
        if (tree.trigger.conditions) {
          return tree.trigger.conditions.every(c =>
            evaluateCondition(c, tree.npcId, currentDay)
          );
        }
        return true;
      },

      startManualDialog: (tree, currentDay) => {
        if (!get().canStartManualDialog(tree, currentDay)) return;
        get().scheduleDialog(tree.id, tree.npcId, currentDay);
        get().startNextDialog();
      },

      resetDialogs: () => set({ activeDialog: null, pendingDialogs: [], dialogHistory: [] }),
    }),
    { name: 'dialog-storage' }
  )
);
