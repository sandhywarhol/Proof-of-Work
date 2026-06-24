import { create } from 'zustand';
import { ProjectIncident } from '@/types/project';

export type ProjectEventType = 'viral' | 'investor_offer' | 'incident';

export interface ProjectGameEvent {
  id: string;
  type: ProjectEventType;
  projectId: string;
  projectName: string;
  potentialAmount?: number;
  incident?: ProjectIncident;
}

interface ProjectEventStore {
  queue: ProjectGameEvent[];
  addViralEvent: (projectId: string, projectName: string) => void;
  addInvestorEvent: (projectId: string, projectName: string, potentialAmount: number) => void;
  addIncidentEvent: (projectId: string, projectName: string, incident: ProjectIncident) => void;
  dismissCurrent: () => void;
}

export const useProjectEventStore = create<ProjectEventStore>((set) => ({
  queue: [],

  addViralEvent: (projectId, projectName) =>
    set(state => ({
      queue: [
        ...state.queue,
        { id: `evt_viral_${Date.now()}`, type: 'viral', projectId, projectName },
      ],
    })),

  addInvestorEvent: (projectId, projectName, potentialAmount) =>
    set(state => ({
      queue: [
        ...state.queue,
        { id: `evt_inv_${Date.now()}`, type: 'investor_offer', projectId, projectName, potentialAmount },
      ],
    })),

  addIncidentEvent: (projectId, projectName, incident) =>
    set(state => ({
      queue: [
        ...state.queue,
        { id: `evt_inc_${Date.now()}`, type: 'incident', projectId, projectName, incident },
      ],
    })),

  dismissCurrent: () =>
    set(state => ({ queue: state.queue.slice(1) })),
}));
