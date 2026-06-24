export type JobRole =
  | 'Frontend Developer'
  | 'Backend Developer'
  | 'UI/UX Designer'
  | 'Marketing Specialist'
  | 'Community Manager'
  | 'DevOps Engineer'
  | 'Product Manager'
  | 'Content Creator';

// ─── NPC Worker Registry ──────────────────────────────────────────────────────
// Each NPC is unique — one instance per slot, no duplicate images/names.
// To add a new NPC: add a new entry here + place their SVG in /images/NPC Worker/
// Naming convention: worker_{m|f}_{firstname}.svg

import type {
  NpcPersonalityTrait,
  NpcSpecialization,
  NpcWealthTier,
  NpcSecret,
} from './npc-worker';

export interface NpcWorkerDef {
  id: string;
  name: string;
  gender: 'male' | 'female';
  experience: number;             // fixed years (affects salary & contribution scaling)
  imagePath: string;
  bioTemplate: string;            // {skills} and {exp} are replaced at generation time

  // ── Personality & domain ──
  personality: NpcPersonalityTrait[];  // 1–2 traits
  specialization: NpcSpecialization;

  // ── Wealth ──
  startingWealth: number;         // in game $
  startingWealthTier: NpcWealthTier;

  // ── Secrets ──
  // Potential events — actual unlock logic lives in the event system (future)
  secrets: NpcSecret[];
}

export const NPC_WORKERS: NpcWorkerDef[] = [
  {
    id: 'npc_ryan',
    name: 'Ryan Chen',
    gender: 'male',
    experience: 5,
    imagePath: '/images/NPC Worker/worker_m_ryan.svg',
    bioTemplate: 'Solid {exp}-year background in {skills}. Known for clean code and reliable delivery.',
    personality: ['analytical', 'loyal'],
    specialization: 'full_stack',
    startingWealth: 8_000,
    startingWealthTier: 'comfortable',
    secrets: [
      {
        id: 'ryan_s1',
        title: 'Silent Investor',
        type: 'negative',
        triggerHint: 'Unlock after 20+ days hired + relationship > 60',
        revealText: 'Ryan holds a small stake in a competing project. He assures you it won\'t affect his work.',
      },
      {
        id: 'ryan_s2',
        title: 'Equity Request',
        type: 'neutral',
        triggerHint: 'Unlock after 30+ days hired',
        revealText: 'Ryan quietly asks if you\'d consider offering 1% equity in exchange for a pay cut.',
      },
    ],
  },
  {
    id: 'npc_maya',
    name: 'Maya Tanaka',
    gender: 'female',
    experience: 3,
    imagePath: '/images/NPC Worker/worker_f_maya.svg',
    bioTemplate: '{exp} years specializing in {skills}. Creative thinker, passionate about user experience.',
    personality: ['creative', 'kind'],
    specialization: 'ui_ux',
    startingWealth: 2_500,
    startingWealthTier: 'struggling',
    secrets: [
      {
        id: 'maya_s1',
        title: 'Free Design Sprint',
        type: 'positive',
        triggerHint: 'Unlock after relationship > 70',
        revealText: 'Maya offers to redesign your product\'s entire UI for free over a weekend. She just loves the mission.',
      },
      {
        id: 'maya_s2',
        title: 'Hidden Art Portfolio',
        type: 'neutral',
        triggerHint: 'Unlock after any dialog interaction',
        revealText: 'Maya has a thriving online art store that earns her side income. She never mentioned it.',
      },
    ],
  },
  {
    id: 'npc_alex',
    name: 'Alex Park',
    gender: 'male',
    experience: 7,
    imagePath: '/images/NPC Worker/worker_m_alex.svg',
    bioTemplate: 'Senior-level with {exp} years. Has led teams, built {skills} systems from scratch.',
    personality: ['ambitious', 'greedy'],
    specialization: 'backend',
    startingWealth: 12_000,
    startingWealthTier: 'comfortable',
    secrets: [
      {
        id: 'alex_s1',
        title: 'Equity Demand',
        type: 'negative',
        triggerHint: 'Unlock after 25+ days hired',
        revealText: 'Alex pulls you aside. "I\'ve been building this for months. I want equity or I walk."',
      },
      {
        id: 'alex_s2',
        title: 'Second Job',
        type: 'negative',
        triggerHint: 'Unlock after project health drops below 40',
        revealText: 'Alex has been moonlighting at another startup. His attention has been split the whole time.',
      },
    ],
  },
  {
    id: 'npc_omar',
    name: 'Omar Al-Farsi',
    gender: 'male',
    experience: 4,
    imagePath: '/images/NPC Worker/worker_m_omar.svg',
    bioTemplate: '{exp} years in {skills}. Startup veteran who thrives under pressure.',
    personality: ['volatile', 'mysterious'],
    specialization: 'devops',
    startingWealth: 3_000,
    startingWealthTier: 'struggling',
    secrets: [
      {
        id: 'omar_s1',
        title: 'Crypto Side Scheme',
        type: 'negative',
        triggerHint: 'Unlock after relationship > 50',
        revealText: 'Omar pitches you on a "low-risk" memecoin he\'s been running. He wants server resources.',
      },
      {
        id: 'omar_s2',
        title: 'Sudden Disappearance',
        type: 'negative',
        triggerHint: 'Unlock if project revenue drops to $0 for 3+ days',
        revealText: 'Omar went dark for 3 days. He eventually returns, saying it was a "personal matter."',
      },
    ],
  },
  {
    id: 'npc_mateus',
    name: 'Mateus Ferreira',
    gender: 'male',
    experience: 2,
    imagePath: '/images/NPC Worker/worker_m_mateus.svg',
    bioTemplate: 'Up-and-coming talent with {exp} years hands-on. Learns fast, loves {skills}.',
    personality: ['kind', 'idealistic'],
    specialization: 'frontend',
    startingWealth: 800,
    startingWealthTier: 'broke',
    secrets: [
      {
        id: 'mateus_s1',
        title: 'Personal Loan Offer',
        type: 'positive',
        triggerHint: 'Unlock if player money drops below $500',
        revealText: 'Mateus notices you\'re struggling. He quietly offers you $500 from his own savings. No strings.',
      },
      {
        id: 'mateus_s2',
        title: 'Workplace Crush',
        type: 'neutral',
        triggerHint: 'Unlock after 2+ team members hired',
        revealText: 'Mateus has developed feelings for a coworker. He confides in you and asks for advice.',
      },
    ],
  },
  {
    id: 'npc_sarah',
    name: 'Sarah Okonkwo',
    gender: 'female',
    experience: 6,
    imagePath: '/images/NPC Worker/worker_f_sarah.svg',
    bioTemplate: '{exp} years of growth-focused work in {skills}. Brings data-driven thinking to every project.',
    personality: ['analytical', 'charming'],
    specialization: 'growth_marketing',
    startingWealth: 10_000,
    startingWealthTier: 'comfortable',
    secrets: [
      {
        id: 'sarah_s1',
        title: 'Competitor Intelligence',
        type: 'positive',
        triggerHint: 'Unlock after relationship > 65 + project users > 100',
        revealText: 'Sarah shares confidential growth data she gathered from a competitor\'s ex-employee. It\'s yours to use.',
      },
      {
        id: 'sarah_s2',
        title: 'Consulting on the Side',
        type: 'negative',
        triggerHint: 'Unlock after 20+ days hired',
        revealText: 'Sarah has been running a boutique marketing consulting business. A client is a direct competitor.',
      },
    ],
  },
  {
    id: 'npc_lena',
    name: 'Lena Müller',
    gender: 'female',
    experience: 8,
    imagePath: '/images/NPC Worker/worker_f_lena.svg',
    bioTemplate: 'Industry veteran, {exp} years deep in {skills}. Mentors juniors, ships with precision.',
    personality: ['loyal', 'introverted'],
    specialization: 'product',
    startingWealth: 50_000,
    startingWealthTier: 'wealthy',
    secrets: [
      {
        id: 'lena_s1',
        title: 'Angel Investment Offer',
        type: 'positive',
        triggerHint: 'Unlock after 40+ days hired + relationship > 80',
        revealText: 'Lena reveals she\'s been quietly saving for years. She offers to invest $10,000 personally in your project.',
      },
      {
        id: 'lena_s2',
        title: 'Mentoring a Rival',
        type: 'negative',
        triggerHint: 'Unlock after relationship drops below 30',
        revealText: 'Lena has been mentoring a junior dev at your biggest competitor. She says it\'s "just giving back."',
      },
    ],
  },
  {
    id: 'npc_priya',
    name: 'Priya Patel',
    gender: 'female',
    experience: 3,
    imagePath: '/images/NPC Worker/worker_f_priya.svg',
    bioTemplate: '{exp} years building with {skills}. Detail-oriented with a strong product sense.',
    personality: ['charming', 'rebellious'],
    specialization: 'content_creation',
    startingWealth: 2_000,
    startingWealthTier: 'struggling',
    secrets: [
      {
        id: 'priya_s1',
        title: 'Secret Relationship',
        type: 'neutral',
        triggerHint: 'Unlock after 2+ team members hired + relationship > 55',
        revealText: 'Priya is secretly dating someone on the team. She asks you not to tell anyone — it\'s complicated.',
      },
      {
        id: 'priya_s2',
        title: 'Viral Exposé Threat',
        type: 'negative',
        triggerHint: 'Unlock if player fires or rejects her after relationship > 60',
        revealText: 'Priya posts a vague but pointed thread about "toxic startup culture." Your project gets mentioned.',
      },
    ],
  },
];

export type ApplicantStatus = 'pending' | 'interviewed' | 'hired' | 'rejected';

export type ResponseQuality = 0 | 1 | 2; // bad / average / good

export type InterviewQuestionCategory = 'work' | 'personal' | 'culture';

export interface InterviewQuestion {
  id: string;
  text: string;
  category: InterviewQuestionCategory;
}

export interface InterviewAnswer {
  question: InterviewQuestion;
  responseText: string;
  quality: ResponseQuality;
}

export type InterviewRating = 'poor' | 'below_avg' | 'average' | 'good' | 'excellent';

export interface InterviewResult {
  avgScore: number;        // 0–2
  modifier: number;        // additive multiplier e.g. -0.25 / 0 / +0.30
  rating: InterviewRating;
  answers: InterviewAnswer[];
}

export interface JobApplicant {
  id: string;
  npcId: string;              // references NPC_WORKERS[].id — ensures uniqueness
  name: string;
  gender: 'male' | 'female';
  role: JobRole;
  experience: number;         // years (fixed per NPC)
  skills: string[];
  requestedSalary: number;    // per game-day
  contributionPerDay: number;
  avatar: string;             // image path (from NpcWorkerDef.imagePath)
  bio: string;
  appliedAt: number;          // game day
  status: ApplicantStatus;
  interviewResult?: InterviewResult;

  // Copied from NpcWorkerDef at generation time for quick UI access
  personality: import('./npc-worker').NpcPersonalityTrait[];
  specialization: import('./npc-worker').NpcSpecialization;
}

export interface JobPosting {
  id: string;
  projectId: string;
  projectName: string;
  role: JobRole;
  advertisingCost: number;
  postedAt: number;
  active: boolean;
  applicants: JobApplicant[];
}

export interface JobRoleDef {
  salaryMin: number;
  salaryMax: number;
  contributionMin: number;
  contributionMax: number;
  advertisingCost: number;
  domain: string;
  skills: string[];
}

export const JOB_ROLES: JobRole[] = [
  'Frontend Developer',
  'Backend Developer',
  'UI/UX Designer',
  'Marketing Specialist',
  'Community Manager',
  'DevOps Engineer',
  'Product Manager',
  'Content Creator',
];

export const JOB_ROLE_DEFS: Record<JobRole, JobRoleDef> = {
  'Frontend Developer':   { salaryMin: 150, salaryMax: 400, contributionMin: 30, contributionMax: 70, advertisingCost: 500, domain: 'web interfaces',    skills: ['React', 'TypeScript', 'CSS', 'UI/UX', 'Tailwind'] },
  'Backend Developer':    { salaryMin: 200, salaryMax: 500, contributionMin: 40, contributionMax: 80, advertisingCost: 500, domain: 'APIs and systems',  skills: ['Node.js', 'Python', 'PostgreSQL', 'REST APIs', 'Docker'] },
  'UI/UX Designer':       { salaryMin: 100, salaryMax: 300, contributionMin: 20, contributionMax: 45, advertisingCost: 300, domain: 'user experience',   skills: ['Figma', 'Prototyping', 'Brand Design', 'Illustration'] },
  'Marketing Specialist': { salaryMin: 80,  salaryMax: 250, contributionMin: 15, contributionMax: 35, advertisingCost: 200, domain: 'growth strategy',   skills: ['SEO', 'Content Strategy', 'Growth Hacking', 'Google Ads', 'Analytics'] },
  'Community Manager':    { salaryMin: 60,  salaryMax: 200, contributionMin: 10, contributionMax: 25, advertisingCost: 150, domain: 'online communities', skills: ['Discord', 'Twitter/X', 'Events', 'Moderation', 'Engagement'] },
  'DevOps Engineer':      { salaryMin: 200, salaryMax: 500, contributionMin: 35, contributionMax: 65, advertisingCost: 500, domain: 'infrastructure',    skills: ['AWS', 'Docker', 'CI/CD', 'Kubernetes', 'Linux'] },
  'Product Manager':      { salaryMin: 150, salaryMax: 450, contributionMin: 25, contributionMax: 55, advertisingCost: 400, domain: 'product strategy',  skills: ['Roadmapping', 'Agile', 'User Research', 'Data Analysis', 'Strategy'] },
  'Content Creator':      { salaryMin: 60,  salaryMax: 200, contributionMin: 10, contributionMax: 30, advertisingCost: 150, domain: 'content creation',  skills: ['Copywriting', 'Video Editing', 'SEO', 'Social Media', 'Storytelling'] },
};

// ─── Interview question pool ──────────────────────────────────────────────────
export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  // Work
  { id: 'q_exp',      category: 'work',     text: 'Tell me about your most relevant technical experience.' },
  { id: 'q_challenge',category: 'work',     text: 'Describe a major challenge you solved at a previous job.' },
  { id: 'q_deadline', category: 'work',     text: 'How do you handle tight deadlines and pressure?' },
  { id: 'q_collab',   category: 'work',     text: 'How do you collaborate and communicate with teammates?' },
  { id: 'q_learn',    category: 'work',     text: 'How do you stay updated with trends in your field?' },
  { id: 'q_fail',     category: 'work',     text: 'Tell me about a professional failure and what you learned.' },
  // Personal
  { id: 'q_hobby',    category: 'personal', text: 'What do you like to do outside of work?' },
  { id: 'q_motivate', category: 'personal', text: 'What motivates you in your career?' },
  { id: 'q_future',   category: 'personal', text: 'Where do you see yourself in 5 years?' },
  { id: 'q_stress',   category: 'personal', text: 'How do you handle stress and burnout?' },
  // Culture
  { id: 'q_env',      category: 'culture',  text: 'What kind of work environment helps you thrive?' },
  { id: 'q_feedback', category: 'culture',  text: 'How do you respond to critical feedback?' },
  { id: 'q_startup',  category: 'culture',  text: 'Why do you want to join an early-stage project like this?' },
  { id: 'q_salary',   category: 'culture',  text: 'Are you open to some flexibility on your salary expectations?' },
];

// ─── Response pools per category per quality ─────────────────────────────────
export const RESPONSE_POOLS: Record<InterviewQuestionCategory, Record<'bad' | 'avg' | 'good', string[]>> = {
  work: {
    bad: [
      "Honestly? I'm still figuring a lot of this out as I go. It can get messy.",
      "I don't have the most structured approach, I'll admit. I kind of improvise.",
      "I've been in similar situations but I didn't always handle them well.",
      "That's... not really my strong suit, I'll be real. But I'm working on it.",
      "Hmm, I haven't actually dealt with that much yet. My experience is limited here.",
      "I usually just push through and hope for the best. Doesn't always work.",
    ],
    avg: [
      "I use standard best practices and try to communicate clearly with whoever I'm working with.",
      "I've handled similar things before — not perfectly, but I get the job done reliably.",
      "I break it into smaller tasks and tackle them one by one. It works.",
      "Experience helps here. I have a rough system that generally serves me well.",
      "I stay calm, focus on priorities, and ask for help when I'm genuinely blocked.",
      "I keep up through newsletters and occasional online courses. Nothing special.",
    ],
    good: [
      "This is actually an area I've invested heavily in. I can walk you through my exact process.",
      "I've done exactly this kind of work before and I've gotten really efficient at it.",
      "I actually mentor others in this. It's something of a specialty for me at this point.",
      "I've built systems around this challenge. Happy to share the approach if useful.",
      "I thrive in exactly this kind of situation. It plays to my core strengths.",
      "I've shipped under extreme constraints multiple times. I actually work better under pressure.",
    ],
  },
  personal: {
    bad: [
      "Honestly I don't think about that too much. Life keeps me pretty busy.",
      "I haven't really planned that far ahead. I just take things as they come.",
      "I struggle with that sometimes. It's definitely an area I need to improve.",
      "I don't have a great answer for that one right now.",
      "Hmm. That's kind of a hard question for me.",
      "Not sure, honestly. I just try to get through the week.",
    ],
    avg: [
      "I try to keep a healthy balance between work and personal life. Still working on it.",
      "I have some hobbies that keep me grounded — mostly stuff away from screens.",
      "I have a general direction in mind, though the details are still evolving.",
      "I keep myself busy with learning and building things outside of work.",
      "I think about this fairly often. I want to keep growing and making an impact.",
      "I go to the gym and try to get enough sleep. Basics, but they work for me.",
    ],
    good: [
      "I'm really passionate about this! I actually run a side project related to it.",
      "I've thought deeply about this. I have a clear vision, and this role fits into it perfectly.",
      "Outside of work I teach workshops — it keeps me sharp and lets me give back to the community.",
      "I meditate daily, exercise, and have built routines that consistently keep me at peak performance.",
      "In 5 years I see myself leading a team in this space. This role is the right first step.",
      "I volunteer, travel intentionally, and try to stay curious about the world beyond tech.",
    ],
  },
  culture: {
    bad: [
      "I mostly prefer to work alone, to be honest. Collaboration isn't really my thing.",
      "I'm still figuring out what kind of environment works best for me.",
      "Feedback can be tough to receive. I try, but it doesn't always land well.",
      "I've had some challenges with team dynamics in the past. Not my best trait.",
      "I'm not sure an early-stage thing is exactly what I pictured for myself.",
      "Salary is pretty important to me. I'm not super flexible on that.",
    ],
    avg: [
      "I adapt to different team cultures well. I've worked in many different environments.",
      "I appreciate constructive feedback — that's how I grow. I don't take it personally.",
      "Startups are exciting. I like the pace and the ownership that comes with it.",
      "I'm somewhat flexible on compensation if the culture and mission are right.",
      "Clear communication and shared goals matter a lot to me. Pretty straightforward.",
      "I like teams that move fast and trust each other. That describes most of my best work.",
    ],
    good: [
      "I actually helped shape culture at my last team from the ground up. It's something I care about deeply.",
      "Feedback is a gift — I actively seek it out and document what I learn from it.",
      "Early-stage is where I do my absolute best work. The ambiguity and ownership energize me.",
      "I'm here for the mission, not just the paycheck. Equity and impact matter to me.",
      "I love tight-knit teams where everyone makes a real impact. That's what gets me out of bed.",
      "I thrive in low-hierarchy environments where the best idea wins, not the loudest voice.",
    ],
  },
};

// ─── Rating helpers ───────────────────────────────────────────────────────────
export function scoreToRating(avg: number): { rating: InterviewRating; label: string; modifier: number } {
  if (avg >= 1.7) return { rating: 'excellent',  label: 'Excellent',     modifier:  0.30 };
  if (avg >= 1.3) return { rating: 'good',        label: 'Good Fit',      modifier:  0.15 };
  if (avg >= 0.9) return { rating: 'average',     label: 'Average',       modifier:  0.00 };
  if (avg >= 0.5) return { rating: 'below_avg',   label: 'Below Average', modifier: -0.10 };
  return             { rating: 'poor',        label: 'Poor Fit',      modifier: -0.25 };
}

export function ratingStars(rating: InterviewRating): number {
  return { poor: 1, below_avg: 1, average: 2, good: 3, excellent: 3 }[rating];
}

export function ratingColor(rating: InterviewRating): string {
  return {
    poor:      'text-red-400',
    below_avg: 'text-orange-400',
    average:   'text-yellow-400',
    good:      'text-emerald-400',
    excellent: 'text-cyan-400',
  }[rating];
}
