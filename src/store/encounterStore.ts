import { create } from 'zustand';
import { ActiveEncounter, EncounterConsequences } from '@/types/encounter';
import { LocalizedString } from '@/types/i18n';

interface EncounterStore {
  activeEncounter: ActiveEncounter | null;
  setEncounter: (encounter: ActiveEncounter) => void;
  advancePhase: () => void;
  chooseOption: (response: LocalizedString, consequences: EncounterConsequences | undefined) => void;
  closeEncounter: () => void;
}

export const useEncounterStore = create<EncounterStore>((set, get) => ({
  activeEncounter: null,

  setEncounter: (encounter) => set({ activeEncounter: encounter }),

  advancePhase: () => {
    const { activeEncounter } = get();
    if (!activeEncounter) return;
    const { phase } = activeEncounter;
    if (phase === 'npc_talking') {
      set({ activeEncounter: { ...activeEncounter, phase: 'awaiting_answer' } });
    } else if (phase === 'awaiting_answer') {
      set({ activeEncounter: { ...activeEncounter, phase: 'showing_choices' } });
    } else if (phase === 'npc_response') {
      set({ activeEncounter: { ...activeEncounter, phase: 'ended' } });
    }
  },

  chooseOption: (response, consequences) => {
    const { activeEncounter } = get();
    if (!activeEncounter) return;
    set({
      activeEncounter: {
        ...activeEncounter,
        phase: 'npc_response',
        chosenResponse: response,
        chosenConsequences: consequences ?? null,
      }
    });
  },

  closeEncounter: () => set({ activeEncounter: null }),
}));
