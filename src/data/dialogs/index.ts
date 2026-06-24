import { DialogTree } from '@/types/dialog';
import { ryanDialogTrees } from './npc_ryan';

// ─── Dialog Registry ──────────────────────────────────────────────────────────
// All dialog trees that exist in the game.
// To add new NPC dialogs:
//   1. Create data/dialogs/npc_<name>.ts following the same structure
//   2. Import and spread into ALL_DIALOG_TREES below
//
// The registry is consumed by:
//   - dialogStore.checkAndQueueDialogs() (auto-trigger evaluation each day)
//   - NpcDialogOverlay (reads tree by activeDialog.treeId)

export const ALL_DIALOG_TREES: DialogTree[] = [
  ...ryanDialogTrees,
  // Future NPCs:
  // ...mayaDialogTrees,
  // ...alexDialogTrees,
  // ...omarDialogTrees,
];

// Indexed by tree ID for O(1) lookup at render time
export const DIALOG_TREE_MAP: Record<string, DialogTree> = Object.fromEntries(
  ALL_DIALOG_TREES.map(t => [t.id, t])
);

// All trees for a specific NPC
export function getDialogsForNpc(npcId: string): DialogTree[] {
  return ALL_DIALOG_TREES.filter(t => t.npcId === npcId);
}

// All manual-trigger trees for a specific NPC (for "Talk" button UI)
export function getManualDialogsForNpc(npcId: string): DialogTree[] {
  return ALL_DIALOG_TREES.filter(t => t.npcId === npcId && t.trigger.type === 'manual');
}
