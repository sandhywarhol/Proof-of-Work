import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Project, ProjectTemplate, ProjectTeamMember, ProjectIncident, DailyActionId } from '@/types/project';
import projectTemplatesData from '@/data/project-templates.json';
import { useLocationStore } from './locationStore';
import { useQuestStore } from './questStore';
import { useProjectEventStore } from './projectEventStore';
import { usePlayerStore } from './playerStore';
import { useEconomyStore } from './economyStore';
import { useNpcWorkerStore } from './npcWorkerStore';
import { useHiringStore } from './hiringStore';
import { useCompanyStore } from './companyStore';
import { getSkillGateCapabilities } from '@/data/skill-gates';
import { FUNDING_STAGE_CONFIG } from '@/types/company';

const SOLO_WORK_PER_DAY = 50;

// Revenue per user and per reputation point — split out so companyStore can mirror
export const REV_PER_USER = 0.08;
export const REV_PER_REP  = 0.5;

// Monetization multiplier by project category
const CATEGORY_REV_MULT: Record<string, number> = {
  Startup:     1.5,
  Creator:     1.2,
  Media:       1.0,
  Community:   0.7,
  'Open Source': 0.5,
};

export function calcDailyRevenue(users: number, reputation: number, category: string): number {
  const mult = CATEGORY_REV_MULT[category] ?? 1.0;
  return parseFloat(((users * REV_PER_USER + reputation * REV_PER_REP) * mult).toFixed(2));
}

// ─── Incident definitions ────────────────────────────────────────────────────
const INCIDENT_POOL: Omit<ProjectIncident, 'id' | 'daysAlive' | 'resolved' | 'penaltyApplied'>[] = [
  {
    type: 'user_complaint',
    severity: 'low',
    title: 'User Complaint Spike',
    description: 'Multiple users reporting bugs and slow performance. If ignored, users will churn.',
    maxDays: 3,
    energyCost: 15,
  },
  {
    type: 'cyber_attack',
    severity: 'high',
    title: 'Cyber Attack Detected!',
    description: 'Suspicious traffic detected — possible DDoS attack on your servers. Act fast.',
    maxDays: 1,
    energyCost: 40,
  },
  {
    type: 'server_outage',
    severity: 'medium',
    title: 'Server Outage',
    description: 'Your hosting is down. Users cannot access the platform.',
    maxDays: 2,
    energyCost: 25,
  },
  {
    type: 'data_leak',
    severity: 'high',
    title: 'Data Breach Alert!',
    description: 'Potential user data exposure detected. Immediate action required or reputation collapses.',
    maxDays: 1,
    energyCost: 50,
  },
  {
    type: 'bad_review',
    severity: 'medium',
    title: 'Viral Negative Review',
    description: 'A harsh review is spreading on social media. Respond before it does serious damage.',
    maxDays: 2,
    energyCost: 20,
  },
];

function spawnIncident(): ProjectIncident {
  const def = INCIDENT_POOL[Math.floor(Math.random() * INCIDENT_POOL.length)];
  return {
    ...def,
    id: `inc_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    daysAlive: 0,
    resolved: false,
    penaltyApplied: false,
  };
}

// ─── Store ───────────────────────────────────────────────────────────────────
export interface DailyActionResult {
  usersGained: number;
  revenueGained: number;
  reputationGained: number;
  healthGained: number;
  message: string;
}

interface ProjectState {
  activeProjects: Project[];
  archivedProjects: Project[];
  templates: ProjectTemplate[];

  startProject: (templateId: string, customName: string, dayStarted: number) => void;
  workOnProject: (projectId: string, amount: number) => void;
  launchProject: (projectId: string, dayLaunched: number) => void;
  archiveProject: (projectId: string, currentDay: number) => void;
  unarchiveProject: (projectId: string) => void;
  deleteProject: (projectId: string) => void;
  resetProjects: () => void;
  hireTeamMember: (projectId: string, member: ProjectTeamMember) => void;
  removeTeamMember: (projectId: string, npcId: string) => void;
  updateTeamMemberSalary: (projectId: string, npcId: string, newCostPerDay: number) => void;
  performDailyAction: (projectId: string, actionId: DailyActionId, currentDay: number) => DailyActionResult | null;
  resolveIncident: (projectId: string, incidentId: string) => void;
  boostProject: (projectId: string, bonusRevenue: number, bonusUsers: number) => void;
  launchIPO: (projectId: string, valuation: number) => void;

  processDailyUpdates: () => { energyCost: number; moneyCost: number; moneyRevenue: number };
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      activeProjects: [],
      archivedProjects: [],
      templates: projectTemplatesData as ProjectTemplate[],

      startProject: (templateId, customName, dayStarted) => {
        const template = get().templates.find(t => t.id === templateId);
        if (!template) return;

        // Skill gate: enforce active project cap (funding stage max + entrepreneurship bonus)
        const fundingStage = useCompanyStore.getState().fundingStage;
        const stageCap = FUNDING_STAGE_CONFIG[fundingStage].maxProjects;
        const gates = getSkillGateCapabilities(usePlayerStore.getState().skills);
        const effectiveCap = stageCap + gates.activeProjectBonus;
        const currentActive = get().activeProjects.filter(p => p.status === 'Active').length;
        if (currentActive >= effectiveCap) return;

        const newProject: Project = {
          id: `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          templateId,
          customName,
          category: template.category,
          stage: 'Idea',
          status: 'Active',
          progress: 0,
          health: 100,
          reputation: 0,
          revenue: 0,
          revenuePerDay: 0,
          users: 0,
          dailyCost: template.category === 'Startup' ? 50 : 10,
          team: [],
          workRequired: template.baseDifficulty * 100,
          workCompleted: 0,
          dailyActions: {},
          incidents: [],
          createdAt: dayStarted,
        };

        set((state) => ({ activeProjects: [...state.activeProjects, newProject] }));
      },

      workOnProject: (projectId, amount) => {
        const locState = useLocationStore.getState();
        const curLoc = locState.locations.find(l => l.id === locState.currentLocationId);
        const effBuff = curLoc?.buffs.find(b => b.type === 'ProjectEfficiency')?.value ?? 1.0;
        const boostedAmount = Math.floor(amount * effBuff);

        set((state) => {
          const updated = state.activeProjects.map(p => {
            if (p.id !== projectId) return p;
            if (!['Idea', 'Research', 'Build'].includes(p.stage)) return p;

            const newWork = Math.min(p.workCompleted + boostedAmount, p.workRequired);
            const newProgress = (newWork / p.workRequired) * 100;
            let newStage = p.stage;

            if (p.stage === 'Idea' && newProgress >= 20) newStage = 'Research';
            else if (p.stage === 'Research' && newProgress >= 40) newStage = 'Build';
            if (newProgress >= 100) newStage = 'Launch';

            return { ...p, workCompleted: newWork, progress: Math.min(100, newProgress), stage: newStage };
          });
          return { activeProjects: updated };
        });

        useQuestStore.getState().completeQuestByCategory('Project');
      },

      launchProject: (projectId, dayLaunched) => {
        set((state) => ({
          activeProjects: state.activeProjects.map(p =>
            p.id === projectId && p.stage === 'Launch'
              ? { ...p, stage: 'Operate' as const, launchedAt: dayLaunched }
              : p
          ),
        }));
      },

      archiveProject: (projectId, currentDay) => {
        set((state) => {
          const project = state.activeProjects.find(p => p.id === projectId);
          if (!project) return state;

          // 1. Fire human team members and remove them from the project team
          const humanTeam = project.team.filter(m => m.type === 'Human' || !m.type);
          humanTeam.forEach(m => {
            if (m.npcId) {
              useNpcWorkerStore.getState().setFired(m.npcId, currentDay);
            }
          });
          const newTeam = project.team.filter(m => m.type !== 'Human' && !!m.type);

          // 2. Close active job postings and reject pending applicants
          useHiringStore.getState().closeAllPostingsForProject(projectId, currentDay);

          return {
            activeProjects: state.activeProjects.filter(p => p.id !== projectId),
            archivedProjects: [...state.archivedProjects, { ...project, team: newTeam, status: 'Archived' }],
          };
        });
      },

      unarchiveProject: (projectId) => {
        set((state) => {
          const project = state.archivedProjects.find(p => p.id === projectId);
          if (!project) return state;
          
          // Only restore if the project is valid
          return {
            archivedProjects: state.archivedProjects.filter(p => p.id !== projectId),
            // Restore status to Active, but you could also do further checks if needed
            activeProjects: [...state.activeProjects, { ...project, status: 'Active' }],
          };
        });
      },

      deleteProject: (projectId) => {
        useHiringStore.getState().deletePostingsForProject(projectId);
        set((state) => ({
          archivedProjects: state.archivedProjects.filter(p => p.id !== projectId),
        }));
      },

      resetProjects: () => set({ activeProjects: [], archivedProjects: [] }),

      hireTeamMember: (projectId, member) => {
        set((state) => ({
          activeProjects: state.activeProjects.map(p =>
            p.id === projectId ? { ...p, team: [...p.team, member] } : p
          ),
        }));
      },

      removeTeamMember: (projectId, npcId) => {
        set((state) => ({
          activeProjects: state.activeProjects.map(p =>
            p.id !== projectId ? p : { ...p, team: p.team.filter(m => m.npcId !== npcId) }
          ),
        }));
      },

      updateTeamMemberSalary: (projectId, npcId, newCostPerDay) => {
        set((state) => ({
          activeProjects: state.activeProjects.map(p =>
            p.id !== projectId ? p : {
              ...p,
              team: p.team.map(m =>
                m.npcId !== npcId ? m : { ...m, costPerDay: newCostPerDay }
              ),
            }
          ),
        }));
      },

      resolveIncident: (projectId, incidentId) => {
        set((state) => ({
          activeProjects: state.activeProjects.map(p => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              health: Math.min(100, p.health + 5), // small recovery on fix
              incidents: (p.incidents ?? []).map(inc =>
                inc.id === incidentId ? { ...inc, resolved: true } : inc
              ),
            };
          }),
        }));
      },

      boostProject: (projectId, bonusRevenue, bonusUsers) => {
        set((state) => ({
          activeProjects: state.activeProjects.map(p => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              revenue: Math.floor(p.revenue + bonusRevenue),
              users: Math.floor(p.users + bonusUsers),
              isMarketed: true
            };
          }),
        }));
      },

      launchIPO: (projectId, valuation) => {
        const payout = Math.floor(valuation * 0.5);
        usePlayerStore.getState().modifyMoney(payout);
        
        set((state) => ({
          activeProjects: state.activeProjects.map(p => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              isIPO: true,
              stage: 'Mature' // Automatically mature when public
            };
          }),
        }));
      },

      performDailyAction: (projectId, actionId, currentDay) => {
        const { activeProjects } = get();
        const project = activeProjects.find(p => p.id === projectId);
        if (!project) return null;
        if (!['Operate', 'Scale', 'Mature'].includes(project.stage)) return null;

        const lastUsed = (project.dailyActions ?? {})[actionId] ?? -1;
        if (lastUsed >= currentDay) return null;

        let usersGained = 0;
        let revenueGained = 0;
        let reputationGained = 0;
        let healthGained = 0;
        let message = '';

        const rep = project.reputation;
        const users = project.users;

        const evtStore = useProjectEventStore.getState();
        const projName = project.customName || project.templateId;

        switch (actionId) {
          case 'social_media':
            usersGained = Math.floor(5 + rep * 0.5 + Math.random() * 15);
            reputationGained = parseFloat((0.5 + Math.random() * 0.8).toFixed(1));
            message = `+${usersGained} users from social post`;
            if (users + usersGained > 15 && Math.random() < 0.12) {
              evtStore.addViralEvent(projectId, projName);
              message += ' 🔥 Something big might happen...';
            }
            break;
          case 'create_event':
            usersGained = Math.floor(15 + rep * 1.0 + Math.random() * 20);
            reputationGained = parseFloat((1 + Math.random() * 1.5).toFixed(1));
            message = `Event attracted +${usersGained} new people`;
            if (Math.random() < 0.18) {
              evtStore.addViralEvent(projectId, projName);
              message += ' 🔥 Word is spreading fast!';
            }
            break;
          case 'email_marketing':
            revenueGained = parseFloat((users * 0.1 + rep * 0.5 + Math.random() * 20).toFixed(2));
            usersGained = Math.floor(2 + Math.random() * 5);
            message = `+$${revenueGained.toFixed(0)} revenue from email campaign`;
            break;
          case 'find_investors':
            reputationGained = 0.3;
            if (Math.random() < (rep / 150 + 0.15)) {
              const potential = Math.floor((5000 + rep * 200 + Math.random() * 10000) / 100) * 100;
              evtStore.addInvestorEvent(projectId, projName, potential);
              message = 'An investor has responded! Check your messages.';
            } else {
              message = 'Reached out to investors. Keep building reputation.';
            }
            break;
          case 'improve_product':
            healthGained = parseFloat((5 + Math.random() * 5).toFixed(1));
            reputationGained = 0.5;
            message = `Product improved +${healthGained.toFixed(0)} health`;
            break;
        }

        set((state) => ({
          activeProjects: state.activeProjects.map(p => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              users: p.users + usersGained,
              revenue: p.revenue + revenueGained,
              reputation: Math.min(100, p.reputation + reputationGained),
              health: Math.min(100, p.health + healthGained),
              dailyActions: { ...(p.dailyActions ?? {}), [actionId]: currentDay },
            };
          }),
        }));

        return { usersGained, revenueGained, reputationGained, healthGained, message };
      },

      processDailyUpdates: () => {
        const { activeProjects } = get();
        const currentDay = usePlayerStore.getState().day;
        const assetContribution = useEconomyStore.getState().getPersonalAssetBuffs().projectContributionPerDay;

        // Team mood multiplier: 0-100 → 0.7×–1.2× work output
        // 100 mood = +20% productivity, 0 mood = -30%
        const teamMood = useNpcWorkerStore.getState().getTeamMoodScore();
        const moodMultiplier = 0.7 + (teamMood / 100) * 0.5;
        let totalEnergyCost = 0;
        let totalMoneyCost = 0;
        let totalRevenue = 0;

        const updatedProjects = activeProjects.map(p => {
          let updated = { ...p, incidents: [...(p.incidents ?? [])] };

          // Clear expired tags
          if (updated.viralUntilDay && updated.viralUntilDay < currentDay) {
            updated.viralUntilDay = undefined;
          }
          if (updated.fundedUntilDay && updated.fundedUntilDay < currentDay) {
            updated.fundedUntilDay = undefined;
          }

          totalEnergyCost += 5;

          // === BUILD PHASE AUTO-PROGRESS ===
          if (['Idea', 'Research', 'Build'].includes(p.stage)) {
            const teamWork = p.team.reduce((sum, m) => sum + m.contributionPerDay, 0);
            const totalWork = Math.round((SOLO_WORK_PER_DAY + teamWork + assetContribution) * moodMultiplier);
            p.team.forEach(m => { totalMoneyCost += m.costPerDay; });

            const newWork = Math.min(updated.workCompleted + totalWork, p.workRequired);
            const newProgress = (newWork / p.workRequired) * 100;
            updated.workCompleted = newWork;
            updated.progress = Math.min(100, newProgress);

            if (updated.progress >= 100) {
              updated.stage = 'Launch';
            } else if (p.stage === 'Idea' && newProgress >= 20) {
              updated.stage = 'Research';
            } else if (p.stage === 'Research' && newProgress >= 40) {
              updated.stage = 'Build';
            }
          }

          // === OPERATE / SCALE / MATURE ===
          if (['Operate', 'Scale', 'Mature'].includes(p.stage)) {
            totalMoneyCost += p.dailyCost;
            p.team.forEach(m => { totalMoneyCost += m.costPerDay; });

            const dailyRev = calcDailyRevenue(p.users, p.reputation, p.category);
            updated.revenue += dailyRev;       // cumulative total (for display)
            updated.revenuePerDay = dailyRev;  // current daily rate (for company arc)
            totalRevenue += dailyRev;

            // Status bonuses
            if (updated.viralUntilDay && updated.viralUntilDay >= currentDay) {
              updated.users += Math.floor(100 + p.users * 0.1);
            }
            if (updated.fundedUntilDay && updated.fundedUntilDay >= currentDay) {
              updated.health = Math.min(100, updated.health + 5);
            }
            if (updated.isMarketed) {
              updated.users += Math.floor(250 + p.users * 0.15);
              updated.revenue += parseFloat((50 + p.revenue * 0.1).toFixed(2));
              updated.reputation = Math.min(100, updated.reputation + 2.0);
            }

            // Age incidents + apply one-time penalties when deadline passes
            const aged: typeof updated.incidents = [];
            for (const inc of updated.incidents) {
              if (inc.resolved) { aged.push(inc); continue; }
              const next = { ...inc, daysAlive: inc.daysAlive + 1 };
              if (next.daysAlive === next.maxDays + 1 && !inc.penaltyApplied) {
                // One-shot penalty
                switch (inc.severity) {
                  case 'high':   updated.health = Math.max(0, updated.health - 25); updated.users  = Math.max(0, updated.users - 80);  updated.reputation = Math.max(0, updated.reputation - 5); break;
                  case 'medium': updated.health = Math.max(0, updated.health - 12); updated.users  = Math.max(0, updated.users - 25); break;
                  case 'low':    updated.health = Math.max(0, updated.health - 5);  updated.users  = Math.max(0, updated.users - 8);  break;
                }
                aged.push({ ...next, penaltyApplied: true });
              } else if (next.daysAlive > next.maxDays + 4) {
                // Auto-expire very old unresolved incidents
              } else {
                aged.push(next);
              }
            }
            updated.incidents = aged;

            // 6% daily incident chance (capped at 2 active incidents)
            const activeIncidentCount = updated.incidents.filter(i => !i.resolved).length;
            if (activeIncidentCount < 2 && Math.random() < 0.06) {
              const incident = spawnIncident();
              updated.incidents.push(incident);
              useProjectEventStore.getState().addIncidentEvent(p.id, p.customName || p.templateId, incident);
            }

            // Random viral / investor events
            const evtStore = useProjectEventStore.getState();
            const projName = p.customName || p.templateId;
            if (p.users > 20 && p.reputation > 10 && Math.random() < 0.03) {
              evtStore.addViralEvent(p.id, projName);
            }
            if (p.reputation > 15 && Math.random() < 0.02) {
              const potential = Math.floor((8000 + p.reputation * 300 + Math.random() * 15000) / 500) * 500;
              evtStore.addInvestorEvent(p.id, projName, potential);
            }

            updated.health = Math.max(0, updated.health - 1);
          }

          return updated;
        });

        set({ activeProjects: updatedProjects });
        return { energyCost: totalEnergyCost, moneyCost: totalMoneyCost, moneyRevenue: totalRevenue };
      },
    }),
    { name: 'project-storage' }
  )
);
