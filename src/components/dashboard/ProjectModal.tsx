"use client";

import { useEffect, useRef, useState } from "react";
import { useProjectStore, DailyActionResult } from "@/store/projectStore";
import { usePlayerStore } from "@/store/playerStore";
import { useHiringStore } from "@/store/hiringStore";
import { DAILY_ACTIONS, DailyActionId, ProjectCategory, ProjectIncident } from "@/types/project";
import { JOB_ROLES, JOB_ROLE_DEFS, JobRole, NPC_WORKERS } from "@/types/hiring";
import { TRAIT_LABELS, TRAIT_COLORS, SPECIALIZATION_LABELS } from "@/types/npc-worker";
import InterviewModal from "./InterviewModal";
import {
  Rocket, Zap, Play, Clock, ArrowRight, BrainCircuit, Pickaxe,
  X, AlertCircle, Share2, CalendarDays, Mail, TrendingUp, Wrench,
  CheckCircle2, ChevronRight, ShieldAlert, AlertTriangle, Wifi, Activity,
  Briefcase, UserPlus, UserCheck, UserX, ChevronDown, ChevronUp, Inbox, BadgeCheck,
  MessageSquare,
} from "lucide-react";

// ─── Activity log messages per category ──────────────────────────────────────
const BUILD_MSGS: Record<string, string[]> = {
  Startup:      ["⚙️ Implementing core API...", "🔧 Fixing auth bug...", "💾 Optimizing database...", "🎨 Polishing onboarding UI...", "🔒 Adding rate limiting...", "📊 Setting up analytics...", "🚀 Deploying to staging...", "🐛 Debugging payment flow...", "✅ Writing unit tests...", "📱 Fixing mobile layout...", "🔗 Integrating third-party APIs...", "📝 Writing technical docs..."],
  Community:    ["👥 Setting up member roles...", "📢 Creating welcome channels...", "🤝 Building onboarding flow...", "📋 Writing community rules...", "🎉 Planning first event...", "🔔 Setting up notifications..."],
  Creator:      ["🎬 Editing latest video...", "✍️ Writing next script...", "🎨 Designing thumbnail...", "📊 Analyzing metrics...", "📅 Scheduling content calendar...", "🎙️ Recording voiceover..."],
  Media:        ["✍️ Writing newsletter...", "📰 Curating top stories...", "🎙️ Recording episode...", "📊 Analyzing engagement...", "📧 Setting up campaigns...", "🗞️ Formatting layout..."],
  "Open Source":["💻 Reviewing pull requests...", "📝 Writing documentation...", "🔧 Fixing reported bugs...", "⚡ Optimizing performance...", "🤝 Responding to issues...", "🏷️ Tagging next release..."],
};

const OPERATE_MSGS: Record<string, string[]> = {
  Startup:      ["📧 Processing support tickets...", "📊 Analyzing funnel metrics...", "💳 Reconciling payments...", "🔄 Updating feature flags...", "📱 Pushing hotfix build...", "🔍 Monitoring uptime..."],
  Community:    ["💬 Moderating discussions...", "📢 Sending weekly digest...", "🤝 Welcoming new members...", "📋 Reviewing flagged posts..."],
  Creator:      ["📊 Checking engagement...", "💬 Replying to comments...", "📧 Responding to DMs...", "🎬 Reviewing analytics..."],
  Media:        ["📊 Tracking subscriber growth...", "📧 Sending newsletter...", "💬 Engaging with readers...", "📰 Queuing tomorrow's post..."],
  "Open Source":["💻 Merging pull request...", "🐛 Triaging bug reports...", "📝 Updating changelog...", "⭐ Thanking contributors..."],
};

const ROLE_OPERATE_MSGS: Record<string, string[]> = {
  'Frontend Developer': ['Refactoring UI components...', 'Optimizing CSS...', 'Fixing mobile layout...', 'Integrating API...'],
  'Backend Developer': ['Optimizing DB queries...', 'Deploying microservices...', 'Writing API endpoints...', 'Fixing server errors...'],
  'UI/UX Designer': ['Designing wireframes...', 'Testing user flows...', 'Creating prototypes...', 'Polishing design system...'],
  'Marketing Specialist': ['Running ad campaigns...', 'A/B testing copy...', 'Analyzing conversion metrics...', 'Drafting newsletters...'],
  'Community Manager': ['Engaging on Discord...', 'Replying to support tickets...', 'Hosting community AMA...', 'Moderating forums...'],
  'DevOps Engineer': ['Monitoring server uptime...', 'Updating CI/CD pipelines...', 'Scaling infrastructure...', 'Reviewing security logs...'],
  'Product Manager': ['Planning next sprint...', 'Reviewing analytics...', 'Writing product specs...', 'Interviewing users...'],
  'Content Creator': ['Editing video content...', 'Writing new script...', 'Recording voiceover...', 'Designing thumbnails...'],
  'Default': ['Reviewing analytics...', 'Working on tasks...', 'Collaborating with team...', 'Responding to emails...']
};

// ─── Animated build activity log ──────────────────────────────────────────────
function BuildActivityLog({ category }: { category: ProjectCategory }) {
  const msgs = BUILD_MSGS[category] ?? BUILD_MSGS.Startup;
  const [log, setLog] = useState<string[]>([msgs[0]]);
  const idxRef = useRef(0);

  useEffect(() => {
    const t = setInterval(() => {
      idxRef.current = (idxRef.current + 1) % msgs.length;
      setLog(prev => [...prev.slice(-2), msgs[idxRef.current]]);
    }, 2400);
    return () => clearInterval(t);
  }, [msgs]);

  return (
    <div className="space-y-1 font-mono text-[11px]">
      {log.map((msg, i) => (
        <div
          key={`${msg}-${i}`}
          className={`transition-all duration-700 ${i === log.length - 1 ? "opacity-100 text-emerald-400" : "opacity-25 text-emerald-600"}`}
        >
          ▶ {msg}
        </div>
      ))}
    </div>
  );
}

// ─── Live operate status ticker ───────────────────────────────────────────────
function OperateStatusTicker({ category }: { category: ProjectCategory }) {
  const msgs = OPERATE_MSGS[category] ?? OPERATE_MSGS.Startup;
  const [msg, setMsg] = useState(msgs[0]);
  const [fade, setFade] = useState(true);
  const idxRef = useRef(0);

  useEffect(() => {
    const t = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        idxRef.current = (idxRef.current + 1) % msgs.length;
        setMsg(msgs[idxRef.current]);
        setFade(true);
      }, 350);
    }, 3000);
    return () => clearInterval(t);
  }, [msgs]);

  return (
    <div className={`text-[10px] font-mono text-zinc-500 flex items-center gap-1.5 transition-opacity duration-300 ${fade ? "opacity-100" : "opacity-0"}`}>
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
      {msg}
    </div>
  );
}

// ─── Incident severity config ─────────────────────────────────────────────────
const INC_SEV: Record<string, { border: string; badge: string; icon: React.ReactNode }> = {
  high:   { border: "border-red-500/50",    badge: "bg-red-500/15 text-red-300 border-red-500/30",    icon: <ShieldAlert size={13} className="text-red-400 shrink-0" /> },
  medium: { border: "border-orange-500/50", badge: "bg-orange-500/15 text-orange-300 border-orange-500/30", icon: <AlertTriangle size={13} className="text-orange-400 shrink-0" /> },
  low:    { border: "border-yellow-500/40", badge: "bg-yellow-500/10 text-yellow-300 border-yellow-500/30", icon: <Wifi size={13} className="text-yellow-400 shrink-0" /> },
};

// ─── Hiring: Applicant card (expandable email style) ─────────────────────────
function ApplicantCard({
  posting, applicant, day, onInterview,
}: {
  posting: import('@/types/hiring').JobPosting;
  applicant: import('@/types/hiring').JobApplicant;
  day: number;
  onInterview: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { hireApplicant, rejectApplicant } = useHiringStore();

  if (applicant.status === 'rejected') return null;
  const alreadyHired   = applicant.status === 'hired';
  const interviewed    = applicant.status === 'interviewed';
  const res            = applicant.interviewResult;
  const finalContrib   = res
    ? Math.max(1, Math.round(applicant.contributionPerDay * (1 + res.modifier)))
    : applicant.contributionPerDay;

  const RATING_CHIP: Record<string, { label: string; cls: string }> = {
    excellent:  { label: '⭐⭐⭐ Excellent',     cls: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20' },
    good:       { label: '⭐⭐⭐ Good Fit',       cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' },
    average:    { label: '⭐⭐ Average',          cls: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/20' },
    below_avg:  { label: '⭐ Below Avg',         cls: 'bg-orange-500/10 text-orange-300 border-orange-500/20' },
    poor:       { label: '⭐ Poor Fit',          cls: 'bg-red-500/10 text-red-300 border-red-500/20' },
  };

  return (
    <div className={`border rounded-xl overflow-hidden transition-all ${
      alreadyHired ? 'opacity-40 border-white/5' :
      interviewed && res ? (res.modifier >= 0.15 ? 'border-emerald-500/30' : res.modifier <= -0.10 ? 'border-red-500/20' : 'border-white/10') :
      'border-white/10 hover:border-white/20'
    }`}>
      {/* Email row */}
      <button
        onClick={() => !alreadyHired && setExpanded(e => !e)}
        className="w-full flex items-center gap-3 p-4 text-left"
      >
        <div className="w-8 h-8 shrink-0 rounded-full overflow-hidden bg-white border border-white/50 flex items-center justify-center shadow-md">{applicant.avatar.startsWith('/') ? <img src={applicant.avatar} alt="avatar" className="w-full h-full object-cover object-top origin-top scale-[2.5]" /> : <span className="text-2xl">{applicant.avatar}</span>}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-bold text-sm">{applicant.name}</span>
            {alreadyHired && <BadgeCheck size={12} className="text-emerald-400 shrink-0" />}
            {interviewed && res && (
              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full border ${RATING_CHIP[res.rating]?.cls}`}>
                {RATING_CHIP[res.rating]?.label}
              </span>
            )}
            {!interviewed && !alreadyHired && (
              <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full bg-zinc-500/10 border border-zinc-500/20 text-zinc-500">Not interviewed</span>
            )}
          </div>
          <div className="text-zinc-500 text-[10px] flex items-center gap-1.5 flex-wrap mt-0.5">
            <span>{applicant.experience} yr exp</span>
            {applicant.specialization && (
              <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                {SPECIALIZATION_LABELS[applicant.specialization]}
              </span>
            )}
            {applicant.personality?.slice(0, 1).map(t => (
              <span key={t} className={`text-[8px] font-black px-1.5 py-0.5 rounded-full border ${TRAIT_COLORS[t]}`}>
                {TRAIT_LABELS[t]}
              </span>
            ))}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-emerald-400 font-black text-xs">${applicant.requestedSalary}/day</div>
          <div className={`text-[9px] font-bold ${res ? (res.modifier > 0 ? 'text-emerald-500' : res.modifier < 0 ? 'text-red-500' : 'text-zinc-600') : 'text-zinc-600'}`}>
            +{finalContrib} work/day
            {res && res.modifier !== 0 && (
              <span className="ml-1">{res.modifier > 0 ? '↑' : '↓'}</span>
            )}
          </div>
        </div>
        {!alreadyHired && (
          expanded ? <ChevronUp size={14} className="text-zinc-600 shrink-0" /> : <ChevronDown size={14} className="text-zinc-600 shrink-0" />
        )}
      </button>

      {/* Expanded details */}
      {expanded && !alreadyHired && (
        <div className="px-4 pb-4 border-t border-white/5 pt-4 space-y-4">
          <div className="flex gap-3">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-white border-2 border-white/50 flex items-center justify-center shadow-md">{applicant.avatar.startsWith('/') ? <img src={applicant.avatar} alt="avatar" className="w-full h-full object-cover object-top origin-top scale-[2.5]" /> : <span className="text-4xl">{applicant.avatar}</span>}</div>
            <div>
              <div className="text-white font-black text-base">{applicant.name}</div>
              <div className="text-zinc-400 text-xs">{applicant.role} · {applicant.experience} year{applicant.experience !== 1 ? 's' : ''} experience</div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {applicant.skills.map(s => (
                  <span key={s} className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-300">{s}</span>
                ))}
              </div>
            </div>
          </div>

          <p className="text-zinc-400 text-xs leading-relaxed italic">"{applicant.bio}"</p>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-black/40 rounded-lg p-2 text-center">
              <div className="text-[9px] text-zinc-600 uppercase font-bold mb-0.5">Salary Ask</div>
              <div className="text-emerald-400 font-black text-sm">${applicant.requestedSalary}<span className="text-zinc-600 text-[9px] font-normal">/day</span></div>
            </div>
            <div className="bg-black/40 rounded-lg p-2 text-center">
              <div className="text-[9px] text-zinc-600 uppercase font-bold mb-0.5">Work Output</div>
              <div className={`font-black text-sm ${res ? (res.modifier > 0 ? 'text-emerald-400' : res.modifier < 0 ? 'text-red-400' : 'text-blue-400') : 'text-blue-400'}`}>
                +{finalContrib}<span className="text-zinc-600 text-[9px] font-normal">/day</span>
                {res && res.modifier !== 0 && (
                  <span className="text-[9px] ml-1">({res.modifier > 0 ? '+' : ''}{(res.modifier * 100).toFixed(0)}%)</span>
                )}
              </div>
            </div>
            <div className="bg-black/40 rounded-lg p-2 text-center">
              <div className="text-[9px] text-zinc-600 uppercase font-bold mb-0.5">Project</div>
              <div className="text-zinc-300 font-black text-xs">{posting.projectName}</div>
            </div>
          </div>

          <div className="flex gap-2">
            {!interviewed ? (
              <button
                onClick={() => { onInterview(); setExpanded(false); }}
                className="flex-1 flex items-center justify-center gap-2 bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/30 text-blue-300 font-black text-xs py-2.5 rounded-xl uppercase tracking-widest transition-all"
              >
                <MessageSquare size={13} /> Interview
              </button>
            ) : (
              <button
                onClick={() => { onInterview(); setExpanded(false); }}
                className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white font-black text-xs px-4 py-2.5 rounded-xl uppercase tracking-widest transition-all"
              >
                <MessageSquare size={13} /> Re-interview
              </button>
            )}
            <button
              onClick={() => { hireApplicant(posting.id, applicant.id); setExpanded(false); }}
              className="flex items-center justify-center gap-2 bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-500/30 text-emerald-300 font-black text-xs px-4 py-2.5 rounded-xl uppercase tracking-widest transition-all"
            >
              <UserCheck size={13} /> Hire
            </button>
            <button
              onClick={() => { rejectApplicant(posting.id, applicant.id, day); setExpanded(false); }}
              className="flex items-center justify-center gap-2 bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/30 text-zinc-500 hover:text-red-400 font-black text-xs px-4 py-2.5 rounded-xl uppercase tracking-widest transition-all"
            >
              <UserX size={13} /> Pass
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Hiring tab ───────────────────────────────────────────────────────────────
function HiringTab() {
  const { postings, postJob, closePosting } = useHiringStore();
  const { stats, day, modifyMoney } = usePlayerStore();
  const { activeProjects, templates } = useProjectStore();
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<JobRole>('Frontend Developer');
  const [postError, setPostError] = useState<string | null>(null);
  const [postSuccess, setPostSuccess] = useState(false);
  const [interviewTarget, setInterviewTarget] = useState<{
    posting: import('@/types/hiring').JobPosting;
    applicant: import('@/types/hiring').JobApplicant;
  } | null>(null);

  const operatingProjects = activeProjects.filter(p => ['Idea','Research','Build','Operate','Scale','Mature'].includes(p.stage));
  const activePostings = postings.filter(p => p.active);
  const allPendingApplicants = postings.flatMap(p =>
    p.applicants
      .filter(a => a.status === 'pending' || a.status === 'interviewed')
      .map(a => ({ posting: p, applicant: a }))
  ).sort((a, b) => b.applicant.appliedAt - a.applicant.appliedAt);
  const roleDef = JOB_ROLE_DEFS[selectedRole];

  const handlePost = () => {
    if (!selectedProjectId) { setPostError("Select a project first."); return; }
    if (stats.money < roleDef.advertisingCost) { setPostError(`Need $${roleDef.advertisingCost} to post this job.`); return; }
    const proj = activeProjects.find(p => p.id === selectedProjectId);
    if (!proj) return;
    modifyMoney(-roleDef.advertisingCost);
    postJob(selectedProjectId, proj.customName || templates.find(t => t.id === proj.templateId)?.name.en || proj.templateId, selectedRole, roleDef.advertisingCost, day);
    setPostSuccess(true);
    setTimeout(() => setPostSuccess(false), 3000);
    setPostError(null);
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Post new job */}
      <div className="bg-black/40 border border-white/10 rounded-2xl p-6">
        <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-4 flex items-center gap-2">
          <UserPlus size={10} /> Post a Job Opening
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Project selector */}
          <div>
            <label className="text-[9px] text-zinc-600 font-black uppercase tracking-widest block mb-1.5">Project</label>
            <select
              value={selectedProjectId}
              onChange={e => setSelectedProjectId(e.target.value)}
              className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-white text-xs focus:outline-none focus:border-orange-500 transition-colors"
            >
              <option value="">Select project...</option>
              {operatingProjects.map(p => {
                const tpl = templates.find(t => t.id === p.templateId);
                return <option key={p.id} value={p.id}>{p.customName || tpl?.name.en}</option>;
              })}
            </select>
          </div>

          {/* Role selector */}
          <div>
            <label className="text-[9px] text-zinc-600 font-black uppercase tracking-widest block mb-1.5">Role</label>
            <select
              value={selectedRole}
              onChange={e => setSelectedRole(e.target.value as JobRole)}
              className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-white text-xs focus:outline-none focus:border-orange-500 transition-colors"
            >
              {JOB_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        </div>

        {/* Role preview */}
        <div className="bg-white/5 border border-white/5 rounded-xl p-4 mb-4 grid grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-[9px] text-zinc-600 font-black uppercase mb-1">Salary Range</div>
            <div className="text-white text-xs font-black">${roleDef.salaryMin}–${roleDef.salaryMax}<span className="text-zinc-600 text-[9px] font-normal">/day</span></div>
          </div>
          <div>
            <div className="text-[9px] text-zinc-600 font-black uppercase mb-1">Work Output</div>
            <div className="text-blue-400 text-xs font-black">+{roleDef.contributionMin}–{roleDef.contributionMax}<span className="text-zinc-600 text-[9px] font-normal">/day</span></div>
          </div>
          <div>
            <div className="text-[9px] text-zinc-600 font-black uppercase mb-1">Key Skills</div>
            <div className="text-zinc-400 text-[9px]">{roleDef.skills.slice(0, 3).join(', ')}</div>
          </div>
          <div>
            <div className="text-[9px] text-zinc-600 font-black uppercase mb-1">Ad Cost</div>
            <div className="text-orange-400 text-xs font-black">${roleDef.advertisingCost}</div>
          </div>
        </div>

        {postError && <div className="text-red-400 text-[10px] font-bold mb-2 flex items-center gap-1"><AlertCircle size={10} />{postError}</div>}
        {postSuccess && <div className="text-emerald-400 text-[10px] font-bold mb-2 flex items-center gap-1"><CheckCircle2 size={10} /> Job posted! Applications will arrive shortly.</div>}

        <button
          onClick={handlePost}
          disabled={!selectedProjectId || stats.money < roleDef.advertisingCost}
          className="flex items-center gap-2 bg-orange-500/20 hover:bg-orange-500/40 border border-orange-500/30 text-orange-300 px-5 py-2.5 rounded-xl text-xs font-black tracking-widest uppercase transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Briefcase size={13} /> Post Job (−${roleDef.advertisingCost})
        </button>
      </div>

      {/* Active postings */}
      {activePostings.length > 0 && (
        <div>
          <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-3 flex items-center gap-2">
            <Activity size={10} /> Active Listings ({activePostings.length})
          </div>
          <div className="flex flex-col gap-2">
            {activePostings.map(p => {
              const pending = p.applicants.filter(a => a.status === 'pending').length;
              const hired = p.applicants.filter(a => a.status === 'hired').length;
              return (
                <div key={p.id} className="flex items-center gap-3 bg-black/30 border border-white/5 rounded-xl px-4 py-3">
                  <Briefcase size={14} className="text-zinc-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-xs font-bold">{p.role}</div>
                    <div className="text-zinc-500 text-[10px]">{p.projectName} · Posted day {p.postedAt}</div>
                  </div>
                  {pending > 0 && (
                    <span className="text-[9px] font-black text-yellow-300 bg-yellow-500/20 border border-yellow-500/30 px-2 py-0.5 rounded-full">
                      {pending} new
                    </span>
                  )}
                  {hired > 0 && (
                    <span className="text-[9px] font-black text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      {hired} hired
                    </span>
                  )}
                  <button
                    onClick={() => closePosting(p.id)}
                    className="text-zinc-600 hover:text-red-400 text-[9px] font-bold uppercase tracking-wider transition-colors shrink-0"
                  >
                    Close
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Inbox */}
      <div>
        <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-3 flex items-center gap-2">
          <Inbox size={10} /> Applications Inbox
          {allPendingApplicants.length > 0 && (
            <span className="text-[9px] font-black text-orange-300 bg-orange-500/20 border border-orange-500/30 px-2 py-0.5 rounded-full">
              {allPendingApplicants.length} unread
            </span>
          )}
        </div>

        {allPendingApplicants.length === 0 ? (
          <div className="flex flex-col items-center py-16 opacity-40">
            <Inbox size={40} className="text-zinc-700 mb-3" strokeWidth={1} />
            <div className="text-zinc-500 text-sm">No applications yet.</div>
            <div className="text-zinc-600 text-xs mt-1">Post a job to start receiving candidates.</div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {allPendingApplicants.map(({ posting, applicant }) => (
              <ApplicantCard
                key={applicant.id}
                posting={posting}
                applicant={applicant}
                day={day}
                onInterview={() => setInterviewTarget({ posting, applicant })}
              />
            ))}
          </div>
        )}
      </div>

      {/* Hired team overview (all projects) */}
      {postings.some(p => p.applicants.some(a => a.status === 'hired')) && (
        <div>
          <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-3 flex items-center gap-2">
            <UserCheck size={10} /> Hired via Career Center
          </div>
          <div className="flex flex-col gap-2">
            {postings.flatMap(p =>
              p.applicants.filter(a => a.status === 'hired').map(a => (
                <div key={a.id} className="flex items-center gap-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl px-4 py-3 opacity-70">
                  <div className="w-6 h-6 rounded-full overflow-hidden bg-white border border-white/50 flex items-center justify-center shadow-sm">{a.avatar.startsWith('/') ? <img src={a.avatar} alt="avatar" className="w-full h-full object-cover object-top origin-top scale-[2.5]" /> : <span className="text-xl">{a.avatar}</span>}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-xs font-bold">{a.name}</div>
                    <div className="text-zinc-500 text-[10px]">{a.role} · {p.projectName}</div>
                  </div>
                  <div className="text-emerald-400 text-[10px] font-bold">${a.requestedSalary}/day</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Interview modal overlay */}
      {interviewTarget && (
        <InterviewModal
          posting={interviewTarget.posting}
          applicant={interviewTarget.applicant}
          onClose={() => setInterviewTarget(null)}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Tab = 'active' | 'new' | 'archived' | 'hiring';

const ACTION_ICONS: Record<DailyActionId, React.ReactNode> = {
  social_media:    <Share2 size={14} />,
  create_event:    <CalendarDays size={14} />,
  email_marketing: <Mail size={14} />,
  find_investors:  <TrendingUp size={14} />,
  improve_product: <Wrench size={14} />,
};

const ACTION_COLORS: Record<DailyActionId, string> = {
  social_media:    'from-blue-500/20 to-blue-500/5 border-blue-500/30 text-blue-300 hover:border-blue-400/60',
  create_event:    'from-purple-500/20 to-purple-500/5 border-purple-500/30 text-purple-300 hover:border-purple-400/60',
  email_marketing: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/30 text-emerald-300 hover:border-emerald-400/60',
  find_investors:  'from-yellow-500/20 to-yellow-500/5 border-yellow-500/30 text-yellow-300 hover:border-yellow-400/60',
  improve_product: 'from-orange-500/20 to-orange-500/5 border-orange-500/30 text-orange-300 hover:border-orange-400/60',
};

const SOLO_WORK_PER_DAY = 50;

export default function ProjectModal({ isOpen, onClose }: ProjectModalProps) {
  const {
    activeProjects, archivedProjects, templates,
    startProject, workOnProject, launchProject,
    archiveProject, unarchiveProject,
    deleteProject,
    performDailyAction, resolveIncident,
    launchIPO,
  } = useProjectStore();
  const { stats, day, modifyEnergy, modifyMoney } = usePlayerStore();

  const [activeTab, setActiveTab] = useState<Tab>('active');
  const [customProjectName, setCustomProjectName] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ projectId: string; msg: string } | null>(null);

  if (!isOpen) return null;

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 3000);
  };

  const showFeedback = (projectId: string, msg: string) => {
    setActionFeedback({ projectId, msg });
    setTimeout(() => setActionFeedback(null), 3000);
  };

  const handleStartProject = () => {
    if (!selectedTemplateId || !customProjectName.trim()) return;
    startProject(selectedTemplateId, customProjectName.trim(), day);
    setCustomProjectName("");
    setSelectedTemplateId(null);
    setActiveTab('active');
  };

  const handleWork = (projectId: string) => {
    if (stats.energy < 20) { showError("Not enough energy! Rest first."); return; }
    modifyEnergy(-20);
    workOnProject(projectId, 50);
  };

  const handleLaunch = (projectId: string) => {
    launchProject(projectId, day);
  };

  const handleDailyAction = (projectId: string, actionId: DailyActionId, energyCost: number) => {
    if (stats.energy < energyCost) { showError(`Not enough energy! Need ${energyCost} energy.`); return; }
    const result: DailyActionResult | null = performDailyAction(projectId, actionId, day);
    if (!result) { showError("Already done today. Come back tomorrow!"); return; }
    modifyEnergy(-energyCost);
    showFeedback(projectId, result.message);
  };

  const handleFixIncident = (projectId: string, inc: ProjectIncident) => {
    if (stats.energy < inc.energyCost) { showError(`Need ${inc.energyCost} energy to fix this!`); return; }
    modifyEnergy(-inc.energyCost);
    resolveIncident(projectId, inc.id);
    showFeedback(projectId, `✅ Fixed: ${inc.title}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-8 bg-black/60">
      <div className="w-full max-w-[1000px] h-[85vh] flex flex-col bg-white/5 backdrop-blur-3xl border border-white/20 shadow-[0_0_100px_rgba(255,255,255,0.05)] rounded-3xl overflow-hidden font-sans relative">

        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-black/40 shrink-0">
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-300 tracking-[0.15em] uppercase flex items-center gap-3">
            <Rocket size={24} className="text-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
            Project Workspace
          </h1>

          <div className="flex bg-black/60 rounded-xl p-1 border border-white/5">
            {(['active', 'new', 'hiring', 'archived'] as Tab[]).map(tab => {
              const label =
                tab === 'new'      ? '+ New'
                : tab === 'hiring' ? '👔 Hiring'
                : tab === 'archived' ? `Archived (${archivedProjects.length})`
                : `Active (${activeProjects.length})`;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg text-xs font-black tracking-widest uppercase transition-all ${activeTab === tab ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button onClick={onClose} className="text-zinc-400 hover:text-white cursor-pointer bg-white/5 hover:bg-white/10 p-2 rounded-full border border-white/10">
            <X size={22} />
          </button>
        </div>

        {/* Error banner */}
        {errorMsg && (
          <div className="mx-8 mt-4 flex items-center gap-3 bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-xs font-bold shrink-0">
            <AlertCircle size={16} /> {errorMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-8">

          {/* TAB: ACTIVE PROJECTS */}
          {activeTab === 'active' && (
            <div className="flex flex-col gap-6">
              {activeProjects.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 opacity-40">
                  <Pickaxe size={64} className="text-zinc-600 mb-6" strokeWidth={1} />
                  <h3 className="text-xl font-light text-white tracking-[0.2em] uppercase mb-2">No Active Projects</h3>
                  <p className="text-zinc-500 text-sm">Start a new project to change the world.</p>
                </div>
              ) : (
                activeProjects.map(proj => {
                  const tpl = templates.find(t => t.id === proj.templateId);
                  const isBuildPhase = ['Idea', 'Research', 'Build'].includes(proj.stage);
                  const isReadyToLaunch = proj.stage === 'Launch';
                  const isOperating = ['Operate', 'Scale', 'Mature'].includes(proj.stage);
                  const teamWork = proj.team.reduce((sum, m) => sum + m.contributionPerDay, 0);
                  const dailyWork = SOLO_WORK_PER_DAY + teamWork;
                  const workRemaining = proj.workRequired - proj.workCompleted;
                  const daysRemaining = Math.ceil(workRemaining / dailyWork);

                  const activeIncidents = (proj.incidents ?? []).filter(i => !i.resolved);
                  const hasCritical = activeIncidents.some(i => i.severity === 'high');

                  return (
                    <div
                      key={proj.id}
                      className={`bg-black/40 border rounded-2xl p-6 relative overflow-hidden transition-colors ${
                        hasCritical ? "border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.15)]" :
                        activeIncidents.length > 0 ? "border-orange-500/30" :
                        "border-white/10"
                      }`}
                    >
                      {/* Action result feedback */}
                      {actionFeedback?.projectId === proj.id && (
                        <div className="absolute top-4 right-4 flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-3 py-2 rounded-xl text-xs font-bold z-10">
                          <CheckCircle2 size={12} /> {actionFeedback.msg}
                        </div>
                      )}

                      {/* ── INCIDENT BANNERS ── */}
                      {activeIncidents.length > 0 && (
                        <div className="flex flex-col gap-2 mb-5">
                          {activeIncidents.map(inc => {
                            const sty = INC_SEV[inc.severity] ?? INC_SEV.low;
                            const daysLeft = Math.max(0, inc.maxDays - inc.daysAlive);
                            const canFix = stats.energy >= inc.energyCost;
                            return (
                              <div
                                key={inc.id}
                                className={`flex items-center gap-3 p-3 rounded-xl border ${sty.border} bg-black/60`}
                              >
                                {sty.icon}
                                <div className="flex-1 min-w-0">
                                  <div className="text-white text-xs font-black truncate">{inc.title}</div>
                                  <div className="text-zinc-500 text-[10px]">
                                    {daysLeft > 0 ? `${daysLeft} day${daysLeft !== 1 ? 's' : ''} left to fix` : "Overdue — penalty applied"}
                                  </div>
                                </div>
                                <button
                                  onClick={() => canFix && handleFixIncident(proj.id, inc)}
                                  disabled={!canFix}
                                  className={`shrink-0 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border transition-all ${
                                    canFix
                                      ? `${sty.badge} cursor-pointer hover:opacity-80`
                                      : "bg-white/5 text-zinc-600 border-white/10 cursor-not-allowed"
                                  }`}
                                >
                                  {canFix ? `Fix  −${inc.energyCost}⚡` : `Need ${inc.energyCost}⚡`}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Header */}
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-zinc-500 text-[10px] font-black tracking-widest uppercase">{proj.category}</span>
                            <span className="w-1 h-1 bg-zinc-700 rounded-full" />
                            <span className="text-orange-400 text-[10px] font-black tracking-widest uppercase">{proj.stage} Stage</span>
                            {isOperating && (
                              <span className="flex items-center gap-1 text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                                <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse inline-block" /> LIVE
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <h3 className="text-white font-black text-2xl">{proj.customName || tpl?.name.en}</h3>
                            {/* STATUS BADGES */}
                            <div className="flex gap-2">
                              {proj.viralUntilDay && proj.viralUntilDay >= day && (
                                <span className="bg-orange-500/10 border border-orange-500/30 text-orange-400 text-[9px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md shadow-orange-500/20">
                                  🔥 Viral
                                </span>
                              )}
                              {proj.isMarketed && (
                                <span className="bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[9px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md shadow-blue-500/20">
                                  📢 Marketed
                                </span>
                              )}
                              {proj.fundedUntilDay && proj.fundedUntilDay >= day && (
                                <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[9px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md shadow-emerald-500/20">
                                  💰 Funded
                                </span>
                              )}
                              {proj.incidents?.filter(i => !i.resolved).length > 0 && (
                                <span className="bg-red-500/10 border border-red-500/30 text-red-400 text-[9px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md shadow-red-500/20 animate-pulse">
                                  ⚠️ Incident
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-zinc-400 text-sm mt-1">{tpl?.description.en}</p>
                        </div>
                        <div className="text-right shrink-0 ml-4">
                          <div className="text-xs text-zinc-500 font-bold uppercase tracking-wider mb-1">Project Health</div>
                          <div className={`text-xl font-black ${proj.health > 70 ? 'text-emerald-400' : proj.health > 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                            {proj.health.toFixed(0)}%
                          </div>
                          <div className="text-[10px] text-zinc-600 mt-1">Rep: {proj.reputation.toFixed(0)}</div>
                        </div>
                      </div>

                      {/* ── BUILD PHASE: Animated workspace ── */}
                      {isBuildPhase && (
                        <div className="mb-5">
                          {/* Progress bar */}
                          <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider">Build Progress — {proj.stage}</span>
                              {proj.team.length > 0 && (
                                <span className="text-[10px] text-blue-400 font-bold bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full">
                                  {proj.team.length} Team Member{proj.team.length > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-black text-white">{proj.progress.toFixed(0)}%</span>
                          </div>
                          <div className="w-full bg-white/5 h-2.5 rounded-full overflow-hidden mb-2 relative">
                            <div
                              className="bg-gradient-to-r from-orange-500 to-rose-400 h-full transition-all duration-500 relative"
                              style={{ width: `${proj.progress}%` }}
                            >
                              {/* Shimmer */}
                              <div className="absolute inset-0 overflow-hidden rounded-full">
                                <div className="absolute inset-y-0 w-12 bg-white/30" style={{ animation: "shimmer 2s linear infinite", left: "-3rem" }} />
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-3">
                            <span className="flex items-center gap-1">
                              <Clock size={10} />
                              ~{daysRemaining} day{daysRemaining !== 1 ? 's' : ''} remaining
                            </span>
                            <span>{SOLO_WORK_PER_DAY + teamWork} work/day{teamWork === 0 ? ' (solo)' : ''}</span>
                          </div>

                          {/* Team Boost Banner — only shown when team members are hired */}
                          {teamWork > 0 && (
                            <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2.5 mb-3">
                              <div className="flex items-center gap-2">
                                <Zap size={12} className="text-emerald-400" />
                                <span className="text-emerald-400 font-black text-[11px] uppercase tracking-widest">Team Boost Active</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-zinc-500 text-[10px]">{proj.team.length} member{proj.team.length > 1 ? 's' : ''}</span>
                                <span className="text-emerald-300 font-black text-sm">
                                  +{Math.round(((SOLO_WORK_PER_DAY + teamWork) / SOLO_WORK_PER_DAY - 1) * 100)}% faster
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Live work animation area */}
                          <div className="bg-black/60 border border-white/5 rounded-xl p-4 mb-3">
                            <div className="text-[9px] text-zinc-600 font-black uppercase tracking-widest mb-2 flex items-center gap-1.5">
                              <Activity size={9} className="text-emerald-600" /> Auto-working...
                            </div>
                            <BuildActivityLog key={proj.id} category={proj.category} />
                          </div>

                          {/* Working Team — separate from animation area */}
                          <div className="flex flex-col gap-2">
                            {/* Founder */}
                            <div className="flex items-center gap-4 bg-white/5 border border-white/10 p-3 rounded-xl">
                              <div className="w-12 h-12 shrink-0 bg-black/50 rounded-xl flex items-center justify-center border border-white/10 overflow-hidden">
                                <img src="/images/Default Character/Default character.svg" alt="Founder" className="w-full h-full object-cover object-top origin-top scale-[2.5] filter drop-shadow-md" />
                              </div>
                              <div className="flex-1">
                                <div className="text-white font-bold text-xs flex items-center gap-2">
                                  You (Founder)
                                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest px-1.5 py-0.5 bg-black/40 rounded-sm">Leading</span>
                                </div>
                                <div className="text-[10px] text-zinc-400 mt-0.5">
                                  Contributing <span className="text-blue-400 font-bold">+{SOLO_WORK_PER_DAY} work/day</span>
                                </div>
                              </div>
                            </div>

                            {/* Hired team members */}
                            {proj.team.filter(m => m.type === 'Human' || !m.type).map((member) => {
                              const npcDef = NPC_WORKERS.find(n => n.id === member.npcId);
                              const memberName = member.name || npcDef?.name || "Team Member";
                              const avatarSrc = member.avatar || npcDef?.imagePath || "/images/Default Character/Default character.svg";
                              const workerStatuses = ["Coding", "Refactoring", "Testing", "Reviewing", "Debugging", "Designing"];
                              const currentStatus = workerStatuses[(member.id.charCodeAt(0) || 0) % workerStatuses.length];
                              const impactPercent = Math.round((member.contributionPerDay / SOLO_WORK_PER_DAY) * 100);
                              return (
                                <div key={member.id} className="flex items-center gap-4 bg-emerald-500/5 border border-emerald-500/20 p-3 rounded-xl">
                                  <div className="w-12 h-12 shrink-0 bg-white/5 rounded-xl flex items-center justify-center overflow-hidden border border-emerald-500/20">
                                    <img src={avatarSrc} alt={memberName} className="w-full h-full object-cover object-top origin-top scale-[2.5] filter drop-shadow-md" />
                                  </div>
                                  <div className="flex-1">
                                    <div className="text-white font-bold text-xs flex items-center gap-2">
                                      {memberName}
                                      <span className="text-[9px] text-emerald-400 uppercase tracking-widest px-1.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-sm animate-pulse">{currentStatus}...</span>
                                    </div>
                                    <div className="text-[10px] text-zinc-400 mt-0.5">
                                      <span className="text-emerald-400 font-bold">+{member.contributionPerDay} work/day</span>
                                      <span className="text-emerald-600 ml-1.5 font-bold">↑{impactPercent}% boost</span>
                                      <span className="text-zinc-600 ml-1.5">· ${member.costPerDay}/day</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* READY TO LAUNCH */}
                      {isReadyToLaunch && (
                        <div className="mb-5 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                          <div className="text-emerald-400 font-black text-sm mb-1 flex items-center gap-2">
                            <CheckCircle2 size={14} /> Build Complete — Ready to Launch!
                          </div>
                          <p className="text-zinc-400 text-xs">Your project is built. Launch it to start growing users, revenue, and reputation.</p>
                        </div>
                      )}

                      {/* ── OPERATE PHASE: Stats + activity ticker + Daily Management ── */}
                      {isOperating && (
                        <>
                          {/* Stats row */}
                          <div className="flex gap-4 mb-2 p-4 bg-white/5 rounded-xl border border-white/5 flex-wrap">
                            <div>
                              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Revenue</div>
                              <div className="text-lg font-black text-emerald-400">${proj.revenue.toFixed(0)}</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Users</div>
                              <div className="text-lg font-black text-blue-400">{Math.floor(proj.users)}</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Daily Cost</div>
                              <div className="text-lg font-black text-red-400">${proj.dailyCost}</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Reputation</div>
                              <div className="text-lg font-black text-purple-400">{proj.reputation.toFixed(1)}</div>
                            </div>
                            <div className="ml-auto self-end">
                              <OperateStatusTicker key={proj.id} category={proj.category} />
                            </div>
                          </div>

                          {/* Marketing Agency Managed Banner */}
                          {proj.isMarketed && (
                            <div className="mb-4 bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                              <div className="text-blue-400 font-black text-xs uppercase tracking-widest mb-3 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" /> Marketing Agency Campaign Active
                              </div>
                              <div className="flex items-center gap-4 bg-black/40 border border-white/5 p-3 rounded-xl">
                                <div className="w-12 h-12 shrink-0 bg-blue-500/20 rounded-xl flex items-center justify-center overflow-hidden border border-blue-500/30">
                                  <img src="/images/NPC Creative Agency Marketing/Creative Agency Marketing.svg" alt="Marketing Agent" className="w-full h-full object-cover object-top origin-top scale-[2.5] filter drop-shadow-md" />
                                </div>
                                <div className="flex-1">
                                  <div className="text-white font-bold text-xs flex items-center gap-2">
                                    Creative Marketing Agency
                                    <span className="text-[9px] text-blue-400 uppercase tracking-widest px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded-sm animate-pulse">Running Ad Campaigns...</span>
                                  </div>
                                  <div className="text-[10px] text-zinc-400 mt-0.5">
                                    <span className="text-blue-400 font-bold">Massive Daily Boost:</span>
                                    <span className="text-emerald-400 ml-1.5 font-bold">↑ Followers, ↑ Users, ↑ Revenue</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* IPO Section */}
                          {proj.isIPO ? (
                            <div className="mb-4 bg-gradient-to-br from-yellow-500/20 to-yellow-600/5 border border-yellow-500/40 rounded-2xl p-5 relative overflow-hidden shadow-[0_0_30px_rgba(234,179,8,0.15)]">
                              <div className="absolute top-0 right-0 p-6 opacity-10 transform translate-x-4 -translate-y-4">
                                <TrendingUp size={120} className="text-yellow-500" />
                              </div>
                              
                              <div className="flex justify-between items-start mb-4 relative z-10">
                                <div>
                                  <div className="flex items-center gap-3 mb-1">
                                    <span className="bg-yellow-500 text-black font-black text-xs px-2 py-0.5 rounded-sm tracking-widest">
                                      NASDAQ
                                    </span>
                                    <span className="text-yellow-400 font-black text-2xl tracking-widest">
                                      {(proj.customName || proj.templateId).substring(0, 4).toUpperCase()}
                                    </span>
                                  </div>
                                  <div className="text-xs text-yellow-500/70 uppercase tracking-widest font-bold">
                                    Publicly Traded Company
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-[10px] text-yellow-500/70 uppercase font-black tracking-widest mb-1">Share Price</div>
                                  <div className="text-emerald-400 font-black text-xl">
                                    ${Math.max(1.5, ((proj.revenue * 50) + (proj.users * 5)) / 100000).toFixed(2)}
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-4 gap-3 relative z-10">
                                <div className="bg-black/40 border border-yellow-500/20 p-3 rounded-xl">
                                  <div className="text-[9px] text-yellow-500/70 uppercase font-black tracking-widest mb-1">Market Cap</div>
                                  <div className="text-white font-bold text-sm">
                                    ${((proj.revenue * 50) + (proj.users * 5)).toLocaleString()}
                                  </div>
                                </div>
                                <div className="bg-black/40 border border-yellow-500/20 p-3 rounded-xl">
                                  <div className="text-[9px] text-yellow-500/70 uppercase font-black tracking-widest mb-1">Daily Rev</div>
                                  <div className="text-emerald-400 font-bold text-sm">
                                    ${proj.revenue.toLocaleString()}
                                  </div>
                                </div>
                                <div className="bg-black/40 border border-yellow-500/20 p-3 rounded-xl">
                                  <div className="text-[9px] text-yellow-500/70 uppercase font-black tracking-widest mb-1">Global Users</div>
                                  <div className="text-blue-400 font-bold text-sm">
                                    {proj.users.toLocaleString()}
                                  </div>
                                </div>
                                <div className="bg-yellow-500/10 border border-yellow-500/30 p-3 rounded-xl">
                                  <div className="text-[9px] text-yellow-500/90 uppercase font-black tracking-widest mb-1">Your Equity</div>
                                  <div className="text-yellow-400 font-black text-sm">
                                    50.0%
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            isOperating && proj.users > 10000 && proj.revenue > 5000 && (
                              <div className="mb-4 bg-gradient-to-r from-orange-500/10 to-yellow-500/10 border border-orange-500/30 rounded-xl p-4 flex items-center justify-between">
                                <div>
                                  <div className="text-orange-400 font-black text-xs uppercase tracking-widest mb-1">
                                    🚀 Eligible for IPO
                                  </div>
                                  <div className="text-[10px] text-zinc-400">
                                    Go public to cash out! Valuation: <span className="text-emerald-400 font-bold">${((proj.revenue * 50) + (proj.users * 5)).toLocaleString()}</span>
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    if(confirm('Launch IPO and cash out 50% of the company valuation?')) {
                                      launchIPO(proj.id, (proj.revenue * 50) + (proj.users * 5));
                                    }
                                  }}
                                  className="bg-orange-500 text-white font-bold text-xs px-4 py-2 rounded-lg uppercase tracking-wider hover:bg-orange-600 transition-all shadow-[0_0_15px_rgba(249,115,22,0.4)]"
                                >
                                  Go Public
                                </button>
                              </div>
                            )
                          )}

                          {/* Daily Management */}
                          <div className="mb-2">
                            <div className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-3 flex items-center gap-2">
                              <ChevronRight size={10} /> Daily Management — Day {day}
                            </div>
                            <div className="grid grid-cols-5 gap-2">
                              {DAILY_ACTIONS.map(action => {
                                const lastUsed = (proj.dailyActions ?? {})[action.id] ?? -1;
                                const doneToday = lastUsed >= day;
                                return (
                                  <button
                                    key={action.id}
                                    onClick={() => !doneToday && handleDailyAction(proj.id, action.id, action.energyCost)}
                                    disabled={doneToday}
                                    className={`relative flex flex-col items-center gap-2 p-3 rounded-xl border bg-gradient-to-b transition-all text-center
                                      ${doneToday
                                        ? 'opacity-40 cursor-not-allowed bg-white/5 border-white/10 text-zinc-500'
                                        : `${ACTION_COLORS[action.id]} cursor-pointer hover:scale-105`
                                      }`}
                                  >
                                    {doneToday && (
                                      <div className="absolute top-1.5 right-1.5">
                                        <CheckCircle2 size={10} className="text-emerald-400" />
                                      </div>
                                    )}
                                    <div>{ACTION_ICONS[action.id]}</div>
                                    <div className="text-[9px] font-black uppercase tracking-wider leading-tight">{action.label}</div>
                                    <div className="text-[8px] opacity-60">{action.description}</div>
                                    <div className="text-[9px] font-bold mt-0.5">
                                      {doneToday ? 'Done ✓' : `-${action.energyCost} ⚡`}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Live Operations ticker */}
                          <div className="bg-black/60 border border-white/5 rounded-xl p-4 mt-4 mb-3">
                            <div className="text-[9px] text-zinc-600 font-black uppercase tracking-widest mb-2 flex items-center gap-1.5">
                              <Activity size={9} className="text-blue-600" /> Live Operations
                            </div>
                            <OperateStatusTicker key={proj.id} category={proj.category} />
                          </div>

                          {/* Team Roster — separate from ticker, no overflow clip */}
                          <div className="flex flex-col gap-2">
                            {/* Founder */}
                            <div className="flex items-center gap-4 bg-white/5 border border-white/10 p-3 rounded-xl">
                              <div className="w-12 h-12 shrink-0 bg-black/50 rounded-xl flex items-center justify-center border border-white/10 overflow-hidden">
                                <img src="/images/Default Character/Default character.svg" alt="Founder" className="w-full h-full object-cover object-top origin-top scale-[2.5] filter drop-shadow-md" />
                              </div>
                              <div className="flex-1">
                                <div className="text-white font-bold text-xs flex items-center gap-2">
                                  You (Founder)
                                  <span className="text-[9px] text-zinc-500 uppercase tracking-widest px-1.5 py-0.5 bg-black/40 rounded-sm">Managing</span>
                                </div>
                                <div className="text-[10px] text-zinc-400 mt-0.5">Overseeing project operations</div>
                              </div>
                            </div>

                            {/* Hired team members */}
                            {proj.team.filter(m => m.type === 'Human' || !m.type).map((member) => {
                              const npcDef = NPC_WORKERS.find(n => n.id === member.npcId);
                              const memberName = member.name || npcDef?.name || "Team Member";
                              const avatarSrc = member.avatar || npcDef?.imagePath || "/images/Default Character/Default character.svg";
                              
                              const roleName = member.role || "Team Member";
                              const roleMsgs = ROLE_OPERATE_MSGS[roleName] || ROLE_OPERATE_MSGS['Default'];
                              
                              // Stable index based on day and ID
                              const idSum = member.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
                              const msgIndex = (idSum + usePlayerStore.getState().day) % roleMsgs.length;
                              const currentActivity = roleMsgs[msgIndex];

                              return (
                                <div key={member.id} className="flex items-center gap-4 bg-blue-500/5 border border-blue-500/20 p-3 rounded-xl">
                                  <div className="w-12 h-12 shrink-0 bg-white/5 rounded-xl flex items-center justify-center overflow-hidden border border-blue-500/20">
                                    <img src={avatarSrc} alt={memberName} className="w-full h-full object-cover object-top origin-top scale-[2.5] filter drop-shadow-md" />
                                  </div>
                                  <div className="flex-1">
                                    <div className="text-white font-bold text-xs flex flex-wrap items-center gap-2">
                                      {memberName}
                                      <span className="text-[9px] text-blue-400 font-black uppercase tracking-widest px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded-sm">
                                        {roleName}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-zinc-400 mt-1 flex flex-col gap-0.5">
                                      <span className="text-blue-300 animate-pulse">{currentActivity}</span>
                                      <div>
                                        <span className="text-blue-500 font-bold">+{member.contributionPerDay} power/day</span>
                                        <span className="text-zinc-600 ml-1.5">· ${member.costPerDay}/day</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}

                      {/* Action buttons */}
                      <div className="flex items-center gap-3 border-t border-white/10 pt-4 mt-4">
                        {isBuildPhase && (
                          <button
                            onClick={() => handleWork(proj.id)}
                            disabled={stats.energy < 20}
                            className="flex items-center gap-2 bg-orange-500/20 hover:bg-orange-500/40 border border-orange-500/30 text-orange-300 px-5 py-2 rounded-xl text-xs font-black tracking-widest uppercase transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Zap size={14} /> Push Hard (-20 Energy, +50 Work)
                          </button>
                        )}

                        {isReadyToLaunch && (
                          <button
                            onClick={() => handleLaunch(proj.id)}
                            className="flex items-center gap-2 bg-emerald-500 text-black hover:bg-emerald-400 px-5 py-2 rounded-xl text-xs font-black tracking-widest uppercase transition-all shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                          >
                            <Play size={14} fill="currentColor" /> Launch Project
                          </button>
                        )}

                        <button
                          onClick={() => archiveProject(proj.id, day)}
                          className="flex items-center gap-2 bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/30 text-zinc-500 hover:text-red-400 px-4 py-2 rounded-xl text-xs font-black tracking-widest uppercase transition-all ml-auto"
                        >
                          Archive
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB: NEW PROJECT */}
          {activeTab === 'new' && (
            <div className="flex flex-col gap-8 h-full">
              <div className="grid grid-cols-2 gap-4">
                {templates.map(tpl => {
                  const soloDays = Math.ceil((tpl.baseDifficulty * 100) / SOLO_WORK_PER_DAY);
                  return (
                    <button
                      key={tpl.id}
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      className={`text-left p-6 rounded-2xl border transition-all ${selectedTemplateId === tpl.id ? 'bg-orange-500/10 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.2)]' : 'bg-black/40 border-white/10 hover:border-white/30'}`}
                    >
                      <div className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">{tpl.category}</div>
                      <h4 className="text-white font-bold text-lg mb-2">{tpl.name.en}</h4>
                      <p className="text-sm text-zinc-400 mb-4">{tpl.description.en}</p>
                      <div className="flex gap-4">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                          <Pickaxe size={12} /> Diff: {tpl.baseDifficulty}/10
                        </div>
                        <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                          <BrainCircuit size={12} /> Demand: {tpl.baseMarketDemand}
                        </div>
                        <div className="flex items-center gap-1 text-[10px] font-bold text-orange-400/70 uppercase tracking-wider">
                          <Clock size={12} /> ~{soloDays} days solo
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedTemplateId && (
                <div className="mt-auto bg-black/60 p-6 rounded-2xl border border-white/10 flex items-end gap-4 shrink-0">
                  <div className="flex-1">
                    <label className="block text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">Project Name</label>
                    <input
                      type="text"
                      placeholder="Enter a cool name..."
                      value={customProjectName}
                      onChange={(e) => setCustomProjectName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleStartProject()}
                      className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-orange-500 transition-colors"
                    />
                  </div>
                  <button
                    onClick={handleStartProject}
                    disabled={!customProjectName.trim()}
                    className="flex items-center gap-2 bg-white text-black hover:bg-zinc-200 px-8 py-3 rounded-xl text-sm font-black tracking-widest uppercase transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Start Building <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB: HIRING */}
          {activeTab === 'hiring' && <HiringTab />}

          {/* TAB: ARCHIVED */}
          {activeTab === 'archived' && (
            archivedProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 opacity-40">
                <Clock size={64} className="text-zinc-600 mb-6" strokeWidth={1} />
                <h3 className="text-xl font-light text-white tracking-[0.2em] uppercase mb-2">Graveyard & Legacy</h3>
                <p className="text-zinc-500 text-sm">Projects you left behind will appear here.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {archivedProjects.map(proj => {
                  const tpl = templates.find(t => t.id === proj.templateId);
                  return (
                    <div key={proj.id} className="bg-black/30 border border-white/5 rounded-2xl p-5 flex justify-between items-center opacity-70">
                      <div>
                        <div className="text-zinc-500 text-[10px] font-black tracking-widest uppercase mb-1">{proj.category} • {proj.status}</div>
                        <h3 className="text-white font-bold text-lg">{proj.customName || tpl?.name.en}</h3>
                        <div className="text-zinc-500 text-xs mt-1">
                          Reached <span className="text-zinc-300 font-bold">{proj.stage}</span> stage &bull; Users: <span className="text-blue-400 font-bold">{Math.floor(proj.users)}</span> &bull; Revenue: <span className="text-emerald-400 font-bold">${proj.revenue.toFixed(0)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <div className="text-[10px] text-zinc-600 uppercase tracking-wider">Started Day</div>
                          <div className="text-zinc-400 font-bold">{proj.createdAt}</div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => unarchiveProject(proj.id)}
                            className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all"
                          >
                            Restore
                          </button>
                          <button
                            onClick={() => {
                              if(confirm('Are you sure you want to permanently delete this project?')) {
                                deleteProject(proj.id);
                              }
                            }}
                            className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-bold text-xs px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all"
                          >
                            Delete Permanently
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>

      </div>

      {/* CSS for custom animations */}
      <style>{`
        @keyframes workBob {
          0%, 100% { transform: translateY(0px) rotate(-1.5deg); }
          50%       { transform: translateY(-6px) rotate(1.5deg); }
        }
        @keyframes shimmer {
          from { left: -3rem; }
          to   { left: 110%; }
        }
      `}</style>
    </div>
  );
}
