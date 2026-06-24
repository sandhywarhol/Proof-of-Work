import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  NpcWorkerRuntimeState,
  NpcMemoryEntry,
  NpcInteractionType,
  wealthToTier,
} from '@/types/npc-worker';
import { NPC_WORKERS } from '@/types/hiring';
import { useProjectStore } from './projectStore';

// ─── Helpers ─────────────────────────────────────────────────────────────────
function initState(npcId: string): NpcWorkerRuntimeState {
  const def = NPC_WORKERS.find(n => n.id === npcId);
  return {
    npcId,
    wealth: def?.startingWealth ?? 1_000,
    wealthTier: def?.startingWealthTier ?? 'struggling',
    relationshipPoints: 0,
    unlockedSecrets: [],
    memory: [],
    isHired: false,
    emotionalState: {
      mood: 'neutral',
      energy: 'medium',
      openness: 40,
      loyalty: 30,
      stress: 20,
      ambition: 50,
    },
    memoryFlags: {},
    scheduledDialogIds: [],
  };
}

// ─── Store interface ──────────────────────────────────────────────────────────
interface NpcWorkerStoreState {
  states: Record<string, NpcWorkerRuntimeState>; // keyed by npcId

  // Read
  getState: (npcId: string) => NpcWorkerRuntimeState;
  canApply: (npcId: string, currentDay: number) => boolean;

  // Write — interactions
  recordMemory: (
    npcId: string,
    day: number,
    type: NpcInteractionType,
    note: string,
    metadata?: Record<string, unknown>
  ) => void;

  // Relationship
  modifyRelationship: (npcId: string, delta: number) => void;

  // Wealth
  modifyWealth: (npcId: string, delta: number) => void;

  // Hiring lifecycle
  setHired: (npcId: string, projectId: string, day: number) => void;
  setRejected: (npcId: string, day: number) => void;
  setFired: (npcId: string, day: number) => void;

  // Secrets
  unlockSecret: (npcId: string, secretId: string, day: number) => void;

  // Emotional state
  setMood: (npcId: string, mood: string) => void;
  modifyEmotionalStat: (npcId: string, stat: 'openness' | 'loyalty' | 'stress' | 'ambition', delta: number) => void;

  // Memory flags (set by dialog consequences, read by dialog conditions)
  setMemoryFlag: (npcId: string, flag: string, value: boolean | number | string) => void;
  getMemoryFlag: (npcId: string, flag: string) => boolean | number | string | undefined;

  // Dialog scheduling
  scheduleDialog: (npcId: string, dialogId: string) => void;
  consumeScheduledDialog: (npcId: string, dialogId: string) => void;

  // NPC Agency — raise / quit lifecycle
  setCurrentSalary: (npcId: string, salary: number) => void;
  grantRaise: (npcId: string, newSalary: number, day: number) => void;
  denyRaise: (npcId: string, day: number) => void;
  issueQuitNotice: (npcId: string, reason: NonNullable<NpcWorkerRuntimeState['quitNotice']>['reason'], day: number, expiresDay: number) => void;
  clearQuitNotice: (npcId: string) => void;
  processNpcAutonomousEvents: (currentDay: number) => void;

  // Team Mood — 0-100 aggregate of all hired NPCs
  getTeamMoodScore: () => number;
  resetNpcWorkers: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────
export const useNpcWorkerStore = create<NpcWorkerStoreState>()(
  persist(
    (set, get) => ({
      states: {},

      getState: (npcId) => {
        return get().states[npcId] ?? initState(npcId);
      },

      // An NPC can apply if:
      //   1. They're not currently hired
      //   2. Their rejection cooldown has expired (5 game days)
      canApply: (npcId, currentDay) => {
        const s = get().states[npcId];
        if (!s) return true; // never interacted → always available
        if (s.isHired) return false;
        if (s.lastRejectedDay !== undefined && currentDay - s.lastRejectedDay < 5) return false;
        return true;
      },

      recordMemory: (npcId, day, type, note, metadata) => {
        const entry: NpcMemoryEntry = { day, type, note, ...(metadata ? { metadata } : {}) };
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          return {
            states: {
              ...state.states,
              [npcId]: { ...current, memory: [...current.memory, entry] },
            },
          };
        });
      },

      modifyRelationship: (npcId, delta) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          const newPoints = Math.max(0, Math.min(100, current.relationshipPoints + delta));
          return {
            states: {
              ...state.states,
              [npcId]: { ...current, relationshipPoints: newPoints },
            },
          };
        });
      },

      modifyWealth: (npcId, delta) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          const newWealth = Math.max(0, current.wealth + delta);
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                wealth: newWealth,
                wealthTier: wealthToTier(newWealth),
              },
            },
          };
        });
      },

      setHired: (npcId, projectId, day) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          const entry: NpcMemoryEntry = {
            day,
            type: 'hired',
            note: `Hired for project ${projectId}`,
            metadata: { projectId },
          };
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                isHired: true,
                hiredProjectId: projectId,
                memory: [...current.memory, entry],
              },
            },
          };
        });
      },

      setRejected: (npcId, day) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          const entry: NpcMemoryEntry = {
            day,
            type: 'rejected',
            note: 'Player passed on this application.',
          };
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                lastRejectedDay: day,
                memory: [...current.memory, entry],
              },
            },
          };
        });
      },

      setFired: (npcId, day) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          const entry: NpcMemoryEntry = {
            day,
            type: 'fired',
            note: 'Removed from project by player.',
          };
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                isHired: false,
                hiredProjectId: undefined,
                lastRejectedDay: day, // treat firing like rejection for cooldown
                memory: [...current.memory, entry],
              },
            },
          };
        });
      },

      unlockSecret: (npcId, secretId, day) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          if (current.unlockedSecrets.includes(secretId)) return state; // already unlocked
          const entry: NpcMemoryEntry = {
            day,
            type: 'secret_unlocked',
            note: `Secret "${secretId}" revealed.`,
            metadata: { secretId },
          };
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                unlockedSecrets: [...current.unlockedSecrets, secretId],
                memory: [...current.memory, entry],
              },
            },
          };
        });
      },

      setMood: (npcId, mood) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                emotionalState: { ...current.emotionalState, mood },
              },
            },
          };
        });
      },

      modifyEmotionalStat: (npcId, stat, delta) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          const newVal = Math.max(0, Math.min(100, (current.emotionalState[stat] as number) + delta));
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                emotionalState: { ...current.emotionalState, [stat]: newVal },
              },
            },
          };
        });
      },

      setMemoryFlag: (npcId, flag, value) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                memoryFlags: { ...current.memoryFlags, [flag]: value },
              },
            },
          };
        });
      },

      getMemoryFlag: (npcId, flag) => {
        const current = get().states[npcId];
        return current?.memoryFlags?.[flag];
      },

      scheduleDialog: (npcId, dialogId) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          if (current.scheduledDialogIds.includes(dialogId)) return state;
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                scheduledDialogIds: [...current.scheduledDialogIds, dialogId],
              },
            },
          };
        });
      },

      consumeScheduledDialog: (npcId, dialogId) => {
        set(state => {
          const current = state.states[npcId] ?? initState(npcId);
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...current,
                scheduledDialogIds: current.scheduledDialogIds.filter(id => id !== dialogId),
              },
            },
          };
        });
      },

      // ── Agency methods ─────────────────────────────────────────────────────

      setCurrentSalary: (npcId, salary) => set(state => {
        const current = state.states[npcId] ?? initState(npcId);
        return { states: { ...state.states, [npcId]: { ...current, currentSalary: salary } } };
      }),

      grantRaise: (npcId, newSalary, day) => {
        const current = get().states[npcId] ?? initState(npcId);
        const oldSalary = current.currentSalary ?? newSalary;

        // Update project team member's daily cost
        const projectId = current.hiredProjectId;
        if (projectId) {
          useProjectStore.getState().updateTeamMemberSalary(projectId, npcId, newSalary);
        }

        set(state => {
          const cur = state.states[npcId] ?? initState(npcId);
          const entry: NpcMemoryEntry = {
            day,
            type: 'money_received',
            note: `Salary raised from $${oldSalary}/day to $${newSalary}/day.`,
            metadata: { oldSalary, newSalary },
          };
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...cur,
                currentSalary: newSalary,
                lastRaisedDay: day,
                raiseRequest: undefined,
                emotionalState: {
                  ...cur.emotionalState,
                  loyalty: Math.min(100, cur.emotionalState.loyalty + 20),
                  stress: Math.max(0, cur.emotionalState.stress - 10),
                  mood: 'happy',
                },
                memory: [...cur.memory, entry],
              },
            },
          };
        });
      },

      denyRaise: (npcId, day) => {
        set(state => {
          const cur = state.states[npcId] ?? initState(npcId);
          const entry: NpcMemoryEntry = {
            day,
            type: 'conflict',
            note: 'Raise request denied by player.',
          };
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...cur,
                raiseRequest: undefined,
                emotionalState: {
                  ...cur.emotionalState,
                  loyalty: Math.max(0, cur.emotionalState.loyalty - 15),
                  stress: Math.min(100, cur.emotionalState.stress + 10),
                  mood: 'disappointed',
                },
                memory: [...cur.memory, entry],
              },
            },
          };
        });
      },

      issueQuitNotice: (npcId, reason, day, expiresDay) => {
        set(state => {
          const cur = state.states[npcId] ?? initState(npcId);
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...cur,
                quitNotice: { reason, dayNoticed: day, expiresDay },
              },
            },
          };
        });
      },

      clearQuitNotice: (npcId) => {
        set(state => {
          const cur = state.states[npcId] ?? initState(npcId);
          return {
            states: {
              ...state.states,
              [npcId]: {
                ...cur,
                quitNotice: undefined,
                emotionalState: {
                  ...cur.emotionalState,
                  loyalty: Math.min(100, cur.emotionalState.loyalty + 25),
                  stress: Math.max(0, cur.emotionalState.stress - 20),
                  mood: 'relieved',
                },
              },
            },
          };
        });
      },

      processNpcAutonomousEvents: (currentDay) => {
        const { states, scheduleDialog, issueQuitNotice } = get();

        for (const [npcId, npcState] of Object.entries(states)) {
          if (!npcState.isHired) continue;
          const def = NPC_WORKERS.find(n => n.id === npcId);
          if (!def) continue;

          const { emotionalState, raiseRequest, quitNotice, lastRaisedDay } = npcState;
          const { loyalty, stress, ambition } = emotionalState;

          // ── Expire quit notice → auto-fire ────────────────────────────────
          if (quitNotice && currentDay > quitNotice.expiresDay) {
            const projectId = npcState.hiredProjectId;
            if (projectId) {
              useProjectStore.getState().removeTeamMember(projectId, npcId);
            }
            set(s => {
              const cur = s.states[npcId];
              const entry: NpcMemoryEntry = {
                day: currentDay,
                type: 'fired',
                note: `Left the team (no response to quit notice). Reason: ${quitNotice.reason}.`,
              };
              return {
                states: {
                  ...s.states,
                  [npcId]: {
                    ...cur,
                    isHired: false,
                    hiredProjectId: undefined,
                    quitNotice: undefined,
                    memory: [...cur.memory, entry],
                  },
                },
              };
            });
            continue;
          }

          // ── Expire raise request (no action taken — lower loyalty slightly) ─
          if (raiseRequest && currentDay > raiseRequest.expiresDay) {
            set(s => {
              const cur = s.states[npcId];
              return {
                states: {
                  ...s.states,
                  [npcId]: {
                    ...cur,
                    raiseRequest: undefined,
                    emotionalState: {
                      ...cur.emotionalState,
                      loyalty: Math.max(0, cur.emotionalState.loyalty - 8),
                    },
                  },
                },
              };
            });
            continue;
          }

          // ── No active events — evaluate new ones ──────────────────────────
          if (raiseRequest || quitNotice) continue; // already has pending event

          // Quit check — high priority
          const wantsToQuit =
            loyalty < 25 ||
            (stress >= 80 && loyalty < 50) ||
            (def.personality.includes('ambitious') && loyalty < 40 && (lastRaisedDay === undefined || currentDay - lastRaisedDay > 60));

          if (wantsToQuit && Math.random() < 0.12) {
            const reason: NonNullable<NpcWorkerRuntimeState['quitNotice']>['reason'] =
              loyalty < 25 ? 'unhappy' :
              stress >= 80 ? 'overworked' :
              def.personality.includes('ambitious') ? 'better_offer' : 'unhappy';

            issueQuitNotice(npcId, reason, currentDay, currentDay + 3);
            scheduleDialog(npcId, `${npcId}_quit_warning`);
            continue;
          }

          // Raise request check
          const daysSinceRaise = lastRaisedDay !== undefined ? currentDay - lastRaisedDay : currentDay;
          const wantsRaise =
            ambition >= 50 &&
            loyalty < 80 &&
            daysSinceRaise >= 30 &&
            (def.personality.includes('ambitious') || def.personality.includes('greedy') || ambition >= 70);

          if (wantsRaise && Math.random() < 0.15) {
            const currentSalary = npcState.currentSalary ?? 50;
            const raisePercent = def.personality.includes('greedy') ? 0.35 :
                                 def.personality.includes('ambitious') ? 0.25 : 0.15;
            const requestedAmount = Math.round(currentSalary * (1 + raisePercent) / 5) * 5;

            set(s => {
              const cur = s.states[npcId];
              return {
                states: {
                  ...s.states,
                  [npcId]: {
                    ...cur,
                    raiseRequest: {
                      requestedAmount,
                      dayRequested: currentDay,
                      expiresDay: currentDay + 5,
                    },
                  },
                },
              };
            });
            scheduleDialog(npcId, `${npcId}_raise_request`);
          }
        }
      },

      getTeamMoodScore: () => {
        const { states } = get();
        const hired = Object.values(states).filter(s => s.isHired);
        if (hired.length === 0) return 100; // solo founder = full mood

        // Weighted average: loyalty 50%, stress-inverted 30%, openness 20%
        const total = hired.reduce((sum, s) => {
          const loyaltyScore  = s.emotionalState.loyalty;
          const stressScore   = 100 - s.emotionalState.stress;
          const opennessScore = s.emotionalState.openness;
          return sum + (loyaltyScore * 0.5 + stressScore * 0.3 + opennessScore * 0.2);
        }, 0);

        return Math.round(Math.max(0, Math.min(100, total / hired.length)));
      },

      resetNpcWorkers: () => set({ states: {} }),
    }),
    { name: 'npc-worker-storage' }
  )
);
