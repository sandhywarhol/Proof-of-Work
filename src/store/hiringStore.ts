import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  JobPosting, JobApplicant, JobRole, JOB_ROLE_DEFS,
  InterviewResult, NPC_WORKERS, NpcWorkerDef,
} from '@/types/hiring';
import { useProjectStore } from './projectStore';
import { useNpcWorkerStore } from './npcWorkerStore';
import { useCompanyStore } from './companyStore';
import { usePlayerStore } from './playerStore';
import { getSkillGateCapabilities } from '@/data/skill-gates';
import { FUNDING_STAGE_CONFIG } from '@/types/company';

// ─── Helpers ─────────────────────────────────────────────────────────────────
function rndInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function rndRound(min: number, max: number, step = 50): number {
  return Math.round((min + Math.random() * (max - min)) / step) * step;
}

function buildApplicant(npc: NpcWorkerDef, role: JobRole, day: number): JobApplicant {
  const def = JOB_ROLE_DEFS[role];
  const expFactor = (npc.experience - 1) / 7;

  const skillCount = rndInt(2, Math.min(4, def.skills.length));
  const skills = [...def.skills].sort(() => Math.random() - 0.5).slice(0, skillCount);

  const salaryMin = def.salaryMin + (def.salaryMax - def.salaryMin) * expFactor * 0.6;
  const salaryMax = def.salaryMin + (def.salaryMax - def.salaryMin) * (0.35 + expFactor * 0.65);
  const requestedSalary = rndRound(Math.min(salaryMin, salaryMax), Math.max(salaryMin, salaryMax));
  const contributionPerDay = Math.round(
    def.contributionMin + (def.contributionMax - def.contributionMin) * expFactor
  );

  const bio = npc.bioTemplate
    .replace('{exp}', `${npc.experience}`)
    .replace('{skills}', skills.slice(0, 2).join(' & '));

  return {
    id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    npcId: npc.id,
    name: npc.name,
    gender: npc.gender,
    role,
    experience: npc.experience,
    skills,
    requestedSalary,
    contributionPerDay,
    avatar: npc.imagePath,
    bio,
    appliedAt: day,
    status: 'pending',
    personality: npc.personality,
    specialization: npc.specialization,
  };
}

// Removed getOccupiedNpcIds as NPCs can now apply to multiple job postings.
// This prevents the 25-NPC pool from completely starving if the player has many active postings.

// ─── Store ───────────────────────────────────────────────────────────────────
interface HiringState {
  postings: JobPosting[];
  lastProcessedDay: number;

  postJob: (projectId: string, projectName: string, role: JobRole, advertisingCost: number, day: number) => void;
  closePosting: (postingId: string) => void;
  processDailyApplications: (currentDay: number, hiringPoolMultiplier?: number, salaryExpectationMultiplier?: number) => void;
  saveInterviewResult: (postingId: string, applicantId: string, result: InterviewResult) => void;
  hireApplicant: (postingId: string, applicantId: string) => void;
  rejectApplicant: (postingId: string, applicantId: string, day: number) => void;
  closeAllPostingsForProject: (projectId: string, day: number) => void;
  deletePostingsForProject: (projectId: string) => void;
  resetHiring: () => void;
}

export const useHiringStore = create<HiringState>()(
  persist(
    (set, get) => ({
      postings: [],
      lastProcessedDay: 0,

      postJob: (projectId, projectName, role, advertisingCost, day) => {
        const posting: JobPosting = {
          id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
          projectId,
          projectName,
          role,
          advertisingCost,
          postedAt: day,
          active: true,
          applicants: [],
        };

        set(state => ({ postings: [...state.postings, posting] }));
      },

      closePosting: (postingId) => {
        set(state => ({
          postings: state.postings.map(p =>
            p.id === postingId ? { ...p, active: false } : p
          ),
        }));
      },

      processDailyApplications: (currentDay, hiringPoolMultiplier = 1, salaryExpectationMultiplier = 1) => {
        const { lastProcessedDay, postings } = get();
        
        // Handle time travel (e.g., user started a new game but hiringStore wasn't reset)
        let safeLastProcessedDay = lastProcessedDay;
        if (currentDay < lastProcessedDay) {
          safeLastProcessedDay = currentDay - 1;
        }
        
        if (currentDay <= safeLastProcessedDay) return;

        const npcStore = useNpcWorkerStore.getState();
        // Clamp multiplier to reasonable bounds
        const spawnChance = Math.max(0.15, Math.min(0.95, 0.75 * hiringPoolMultiplier));

        const updated = postings.map(posting => {
          if (!posting.active) return posting;

          const newApplicants: JobApplicant[] = [...posting.applicants];
          const postingOccupied = new Set(newApplicants.map(a => a.npcId));

          for (let d = safeLastProcessedDay + 1; d <= currentDay; d++) {
            if (Math.random() < spawnChance) {
              // Filter: not already applied to THIS posting AND not on global cooldown/hired
              const available = NPC_WORKERS.filter(
                npc => !postingOccupied.has(npc.id) && npcStore.canApply(npc.id, d)
              );
              if (available.length === 0) break;

              const npc = available[Math.floor(Math.random() * available.length)];
              postingOccupied.add(npc.id);

              const applicant = buildApplicant(npc, posting.role, d);
              // Apply salary expectation multiplier from active news effects
              if (salaryExpectationMultiplier !== 1) {
                applicant.requestedSalary = Math.round(
                  (applicant.requestedSalary * salaryExpectationMultiplier) / 50
                ) * 50;
              }
              // Record the application in NPC memory
              npcStore.recordMemory(npc.id, d, 'interviewed',
                `Applied for ${posting.role} on "${posting.projectName}"`,
                { postingId: posting.id, role: posting.role }
              );
              newApplicants.push(applicant);
            }
          }

          return { ...posting, applicants: newApplicants };
        });

        set({ postings: updated, lastProcessedDay: currentDay });
      },

      saveInterviewResult: (postingId, applicantId, result) => {
        const posting = get().postings.find(p => p.id === postingId);
        const applicant = posting?.applicants.find(a => a.id === applicantId);

        if (applicant) {
          // Small relationship boost for completing the interview
          const relationshipDelta = result.avgScore >= 1 ? 10 : 5;
          useNpcWorkerStore.getState().modifyRelationship(applicant.npcId, relationshipDelta);
          useNpcWorkerStore.getState().recordMemory(
            applicant.npcId, applicant.appliedAt, 'interviewed',
            `Interview completed. Rating: ${result.rating}`,
            { rating: result.rating, avgScore: result.avgScore, modifier: result.modifier }
          );
        }

        set(state => ({
          postings: state.postings.map(p =>
            p.id !== postingId ? p : {
              ...p,
              applicants: p.applicants.map(a =>
                a.id !== applicantId ? a : { ...a, status: 'interviewed' as const, interviewResult: result }
              ),
            }
          ),
        }));
      },

      hireApplicant: (postingId, applicantId) => {
        const posting = get().postings.find(p => p.id === postingId);
        const applicant = posting?.applicants.find(a => a.id === applicantId);
        if (!posting || !applicant) return;

        // Skill gate: enforce team size cap (funding stage max + leadership bonus)
        const fundingStage = useCompanyStore.getState().fundingStage;
        const stageCap = FUNDING_STAGE_CONFIG[fundingStage].maxTeamSize;
        const gates = getSkillGateCapabilities(usePlayerStore.getState().skills);
        const effectiveCap = stageCap + gates.teamSizeBonus;
        const project = useProjectStore.getState().activeProjects.find(p => p.id === posting.projectId);
        const currentTeamSize = project?.team.filter(m => m.type === 'Human').length ?? 0;
        if (currentTeamSize >= effectiveCap) return;

        const modifier = applicant.interviewResult?.modifier ?? 0;
        const finalContribution = Math.max(1, Math.round(applicant.contributionPerDay * (1 + modifier)));

        // Skill gate: salary discount from negotiation skill
        const discountedSalary = Math.round(
          applicant.requestedSalary * (1 - gates.salaryDiscountFraction)
        );

        useProjectStore.getState().hireTeamMember(posting.projectId, {
          id: applicant.id,
          npcId: applicant.npcId,
          role: applicant.role,
          costPerDay: discountedSalary,
          contributionPerDay: finalContribution,
          type: 'Human',
          name: applicant.name,
          avatar: applicant.avatar,
        });

        // NPC runtime: mark as hired, set initial salary, relationship boost
        const npcStore = useNpcWorkerStore.getState();
        npcStore.setHired(applicant.npcId, posting.projectId, applicant.appliedAt);
        npcStore.setCurrentSalary(applicant.npcId, applicant.requestedSalary);
        npcStore.modifyRelationship(applicant.npcId, 15);

        set(state => ({
          postings: state.postings.map(p =>
            p.id !== postingId ? p : {
              ...p,
              applicants: p.applicants.map(a =>
                a.id === applicantId ? { ...a, status: 'hired' as const } : a
              ),
            }
          ),
        }));
      },

      rejectApplicant: (postingId, applicantId, day) => {
        const posting = get().postings.find(p => p.id === postingId);
        const applicant = posting?.applicants.find(a => a.id === applicantId);

        if (applicant) {
          // NPC runtime: start 5-day cooldown, small relationship penalty
          useNpcWorkerStore.getState().setRejected(applicant.npcId, day);
          useNpcWorkerStore.getState().modifyRelationship(applicant.npcId, -5);
        }

        set(state => ({
          postings: state.postings.map(p =>
            p.id !== postingId ? p : {
              ...p,
              applicants: p.applicants.map(a =>
                a.id === applicantId ? { ...a, status: 'rejected' as const } : a
              ),
            }
          ),
        }));
      },

      closeAllPostingsForProject: (projectId, day) => {
        const { postings } = get();
        const npcStore = useNpcWorkerStore.getState();
        
        const updated = postings.map(p => {
          if (p.projectId !== projectId) return p;
          
          // For active/pending applicants in this project, set to rejected
          const newApplicants = p.applicants.map(a => {
            if (a.status === 'pending' || a.status === 'interviewed') {
              npcStore.setRejected(a.npcId, day);
              return { ...a, status: 'rejected' as const };
            }
            return a;
          });
          
          return { ...p, active: false, applicants: newApplicants };
        });
        
        set({ postings: updated });
      },

      deletePostingsForProject: (projectId) => {
        set(state => ({
          postings: state.postings.filter(p => p.projectId !== projectId)
        }));
      },

      resetHiring: () => {
        set({ postings: [], lastProcessedDay: 0 });
      },
    }),
    { name: 'hiring-storage' }
  )
);
