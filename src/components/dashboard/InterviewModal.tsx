"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  JobApplicant, JobPosting,
  INTERVIEW_QUESTIONS, RESPONSE_POOLS,
  InterviewAnswer, InterviewResult, InterviewRating,
  scoreToRating, ratingStars, ratingColor,
  ResponseQuality,
} from "@/types/hiring";
import {
  TRAIT_LABELS, TRAIT_COLORS, SPECIALIZATION_LABELS,
} from "@/types/npc-worker";
import { useHiringStore } from "@/store/hiringStore";
import { usePlayerStore } from "@/store/playerStore";
import { Star, TrendingUp, TrendingDown, Minus } from "lucide-react";

const TYPEWRITER_MS = 35;
const STICKER_FILTER = "drop-shadow(2px 0 0 white) drop-shadow(-2px 0 0 white) drop-shadow(0 2px 0 white) drop-shadow(0 -2px 0 white) drop-shadow(0 15px 25px rgba(0,0,0,0.6))";

const playSfx = (src: string, vol = 0.55) => {
  if (typeof window === "undefined") return;
  try { const a = new Audio(src); a.volume = vol; a.play().catch(() => {}); } catch {}
};

function rollResponse(category: 'work' | 'personal' | 'culture', experience: number): { text: string; quality: ResponseQuality } {
  const r = Math.random();
  const goodChance = 0.22 + (experience / 8) * 0.38;
  const badChance  = 0.32 - (experience / 8) * 0.22;

  let quality: ResponseQuality;
  if (r < badChance)              quality = 0;
  else if (r > 1 - goodChance)   quality = 2;
  else                            quality = 1;

  const pool = RESPONSE_POOLS[category];
  const key: 'bad' | 'avg' | 'good' = quality === 0 ? 'bad' : quality === 1 ? 'avg' : 'good';
  const texts = pool[key];
  const text = texts[Math.floor(Math.random() * texts.length)];
  return { text, quality };
}

function Tag({ children, color }: { children: React.ReactNode; color: string }) {
  return <span className={`text-[10px] font-bold ${color}`}>{children}</span>;
}

interface InterviewModalProps {
  posting: JobPosting;
  applicant: JobApplicant;
  onClose: () => void;
}

type Phase = 'intro' | 'questions' | 'pendingResponse' | 'summary';

export default function InterviewModal({ posting, applicant, onClose }: InterviewModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { saveInterviewResult, hireApplicant, rejectApplicant } = useHiringStore();
  const { identity, day } = usePlayerStore();

  const questions = useMemo(() => {
    const work    = INTERVIEW_QUESTIONS.filter(q => q.category === 'work').sort(() => Math.random() - 0.5).slice(0, 2);
    const personal= INTERVIEW_QUESTIONS.filter(q => q.category === 'personal').sort(() => Math.random() - 0.5).slice(0, 1);
    const culture = INTERVIEW_QUESTIONS.filter(q => q.category === 'culture').sort(() => Math.random() - 0.5).slice(0, 1);
    
    const selectedIds = new Set([...work, ...personal, ...culture].map(q => q.id));
    const extra   = INTERVIEW_QUESTIONS.filter(q => !selectedIds.has(q.id)).sort(() => Math.random() - 0.5).slice(0, 1);
    
    return [...work, ...personal, ...culture, ...extra].sort(() => Math.random() - 0.5);
  }, []);

  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<InterviewAnswer[]>([]);
  const [result, setResult] = useState<InterviewResult | null>(null);
  const [pendingResponse, setPendingResponse] = useState<InterviewAnswer | null>(null);

  const [displayed, setDisplayed] = useState("");
  const [typing,    setTyping]    = useState(false);
  const timer   = useRef<NodeJS.Timeout | null>(null);
  const prevRef = useRef<Phase | null>(null);

  const [npcErr,  setNpcErr]  = useState(false);
  const [plyErr,  setPlyErr]  = useState(false);

  const askedIds = new Set(answers.map(a => a.question.id));
  const remaining = questions.filter(q => !askedIds.has(q.id));

  const name = identity.name || "Player";
  const playerSrc = plyErr ? "/images/Default Character/Default character.svg" : (identity.characterUrl ?? "/images/Default Character/Default character.svg");
  const applicantSrc = npcErr || !applicant.avatar.startsWith('/') ? "/images/Default Character/Default character.svg" : applicant.avatar;

  // SFX triggers
  useEffect(() => {
    if (phase === prevRef.current) return;
    prevRef.current = phase;
    if (phase === 'intro' || phase === 'pendingResponse' || phase === 'summary') {
      playSfx("/audio/sfx/npc-speak.mp3");
    } else if (phase === 'questions') {
      playSfx("/audio/sfx/player-turn.mp3");
    }
  }, [phase]);

  // Typewriter
  useEffect(() => {
    let target = "";
    if (phase === 'intro') {
      target = `Thank you for having me! I'm ${applicant.name} and I've been following this project with a lot of interest.\nI bring ${applicant.experience} year${applicant.experience !== 1 ? 's' : ''} of experience working in ${applicant.skills[0]} and ${applicant.skills[1] ?? 'related areas'}. I'm excited to learn more about the role.`;
    } else if (phase === 'pendingResponse' && pendingResponse) {
      target = pendingResponse.responseText;
    } else if (phase === 'summary') {
      target = "That's all my answers. What do you think? Do I get the job?";
    } else {
      setDisplayed("");
      setTyping(false);
      return;
    }

    setDisplayed(""); 
    setTyping(true);
    let i = 0;
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      i++;
      setDisplayed(target.slice(0, i));
      if (i >= target.length) {
        clearInterval(timer.current!);
        setTyping(false);
      }
    }, TYPEWRITER_MS);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [phase, pendingResponse, applicant]);

  const skipTyping = () => {
    if (!typing) return;
    if (timer.current) clearInterval(timer.current);
    if (phase === 'intro') {
      setDisplayed(`Thank you for having me! I'm ${applicant.name} and I've been following this project with a lot of interest.\nI bring ${applicant.experience} year${applicant.experience !== 1 ? 's' : ''} of experience working in ${applicant.skills[0]} and ${applicant.skills[1] ?? 'related areas'}. I'm excited to learn more about the role.`);
    } else if (phase === 'pendingResponse' && pendingResponse) {
      setDisplayed(pendingResponse.responseText);
    } else if (phase === 'summary') {
      setDisplayed("That's all my answers. What do you think? Do I get the job?");
    }
    setTyping(false);
  };

  const handleAsk = (q: typeof questions[0]) => {
    playSfx("/audio/sfx/select.mp3", 0.6);
    const { text, quality } = rollResponse(q.category, applicant.experience);
    const answer: InterviewAnswer = { question: q, responseText: text, quality };
    setPendingResponse(answer);
    setPhase('pendingResponse');
  };

  const handleAcknowledge = () => {
    if (!pendingResponse) return;
    playSfx("/audio/sfx/select.mp3", 0.6);
    const newAnswers = [...answers, pendingResponse];
    setPendingResponse(null);
    setAnswers(newAnswers);
    if (newAnswers.length >= questions.length) {
      finishInterview(newAnswers);
    } else {
      setPhase('questions');
    }
  };

  const finishInterview = (finalAnswers: InterviewAnswer[]) => {
    const avgScore = finalAnswers.reduce((s, a) => s + a.quality, 0) / finalAnswers.length;
    const { rating, modifier } = scoreToRating(avgScore);
    const res: InterviewResult = { avgScore, modifier, rating, answers: finalAnswers };
    setResult(res);
    saveInterviewResult(posting.id, applicant.id, res);
    setPhase('summary');
  };

  const handleEndEarly = () => {
    playSfx("/audio/sfx/select.mp3", 0.6);
    if (answers.length === 0) { onClose(); return; }
    finishInterview(answers);
  };

  const handleHire = () => {
    playSfx("/audio/sfx/select.mp3", 0.6);
    hireApplicant(posting.id, applicant.id);
    onClose();
  };

  const handlePass = () => {
    playSfx("/audio/sfx/select.mp3", 0.6);
    rejectApplicant(posting.id, applicant.id, day);
    onClose();
  };

  const npcTalks = phase === 'intro' || phase === 'pendingResponse' || phase === 'summary';
  const playerChoices = phase === 'questions';
  const CATEGORY_LABEL: Record<string, string> = { work: '💼 Work', personal: '🙋 Personal', culture: '🌱 Culture' };

  const finalContribution = result
    ? Math.max(1, Math.round(applicant.contributionPerDay * (1 + result.modifier)))
    : applicant.contributionPerDay;

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[75] pointer-events-auto overflow-hidden bg-black flex items-center justify-center">
      {/* Background */}
      <img src="/images/Background/pitch room.png" alt="Pitch Room" className="absolute inset-0 w-full h-full object-cover blur-md opacity-60 scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60 pointer-events-none" />

      {/* Header Info */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-start pointer-events-none z-20">
        <div className="bg-black/60 backdrop-blur-md border border-white/10 p-4 rounded-2xl shadow-xl pointer-events-auto">
          <div className="text-[10px] text-zinc-400 font-black uppercase tracking-widest mb-1">Interview · {posting.projectName}</div>
          <div className="text-white font-black text-xl mb-2">
            {applicant.name}
            <span className="text-zinc-500 font-bold text-sm"> — {applicant.role}</span>
          </div>

          {/* Personality traits + specialization */}
          <div className="flex flex-wrap gap-1.5 mb-2">
            {applicant.specialization && (
              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 uppercase tracking-wide">
                ◈ {SPECIALIZATION_LABELS[applicant.specialization]}
              </span>
            )}
            {applicant.personality?.map(trait => (
              <span key={trait} className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${TRAIT_COLORS[trait]} uppercase tracking-wide`}>
                {TRAIT_LABELS[trait]}
              </span>
            ))}
          </div>

          {/* Skills */}
          <div className="flex flex-wrap gap-1.5">
            {applicant.skills.map(s => (
              <span key={s} className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">{s}</span>
            ))}
          </div>
        </div>
        <div className="flex gap-3 pointer-events-auto">
          <div className="bg-black/60 backdrop-blur-md border border-white/10 p-3 rounded-xl shadow-xl text-center">
            <div className="text-[9px] text-zinc-400 font-black uppercase mb-1">Salary</div>
            <div className="text-emerald-400 font-black">${applicant.requestedSalary}<span className="text-zinc-500 text-[10px]">/d</span></div>
          </div>
          <div className="bg-black/60 backdrop-blur-md border border-white/10 p-3 rounded-xl shadow-xl text-center">
            <div className="text-[9px] text-zinc-400 font-black uppercase mb-1">Base Output</div>
            <div className="text-blue-400 font-black">+{applicant.contributionPerDay}<span className="text-zinc-500 text-[10px]">/d</span></div>
          </div>
        </div>
      </div>

      {/* Sprites */}
      <img
        src={applicantSrc}
        alt={applicant.name}
        onError={() => setNpcErr(true)}
        className="absolute object-contain object-bottom z-0"
        style={{
          bottom: "-65%",
          left:   "80%",
          height: "150%",
          opacity: npcTalks ? 1 : 0.4,
          transform: "translateX(-50%)",
          transition: "opacity 0.35s, transform 0.35s",
          pointerEvents: "none",
          filter: STICKER_FILTER,
        }}
        draggable={false}
      />

      <img
        src={playerSrc}
        alt={name}
        onError={() => setPlyErr(true)}
        className="absolute object-contain object-bottom z-0"
        style={{
          bottom: "-65%",
          left:   "20%",
          height: "150%",
          opacity: playerChoices ? 1 : 0.4,
          transform: `translateX(-50%) scaleX(-1)`,
          transition: "opacity 0.35s, transform 0.35s",
          pointerEvents: "none",
          filter: STICKER_FILTER,
        }}
        draggable={false}
      />

      {/* Bubble / Choices Container */}
      {npcTalks && (
        <div
          className="absolute pointer-events-auto cursor-pointer z-10 flex justify-center"
          style={{ bottom: "75px", left: "50%", transform: "translateX(-50%)", width: "80%", maxWidth: "1000px" }}
          onClick={skipTyping}
        >
          <div
            className="relative rounded-[40px] px-10 py-8 shadow-[0_12px_48px_rgba(0,0,0,0.5)] border-4 border-[#e5dec9] w-full"
            style={{ background: "#f0ead8", minHeight: "150px" }}
          >
            <div className="mb-2 ml-1">
              <span className="bg-black/80 backdrop-blur-sm text-white text-[13px] font-black px-3.5 py-1 rounded-full tracking-wide shadow">
                {applicant.name}
              </span>
            </div>
            <p className="text-[#18180f] text-[22px] leading-relaxed font-bold whitespace-pre-line" style={{ minHeight: "64px" }}>
              {displayed}
              {typing && <span className="inline-block w-[3px] h-6 bg-zinc-600 ml-1 align-middle animate-pulse" />}
            </p>

            {!typing && phase === 'intro' && (
              <div className="flex justify-end mt-4">
                <button
                  onClick={e => { e.stopPropagation(); playSfx("/audio/sfx/select.mp3", 0.6); setPhase('questions'); }}
                  className="flex items-center gap-2.5 bg-[#18180f] hover:bg-emerald-500 text-[#f0ead8] hover:text-[#18180f] font-black text-[13px] tracking-[0.15em] uppercase px-6 py-3 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.15)] hover:shadow-[0_4px_20px_rgba(16,185,129,0.3)] transition-all scale-100 hover:scale-105 active:scale-95 cursor-pointer group"
                >
                  <span>Start Interview</span>
                </button>
              </div>
            )}

            {!typing && phase === 'pendingResponse' && (
              <div className="flex justify-end mt-4">
                <button
                  onClick={e => { e.stopPropagation(); handleAcknowledge(); }}
                  className="flex items-center gap-2.5 bg-[#18180f] hover:bg-emerald-500 text-[#f0ead8] hover:text-[#18180f] font-black text-[13px] tracking-[0.15em] uppercase px-6 py-3 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.15)] hover:shadow-[0_4px_20px_rgba(16,185,129,0.3)] transition-all scale-100 hover:scale-105 active:scale-95 cursor-pointer group"
                >
                  <span>Continue</span>
                </button>
              </div>
            )}

            {!typing && phase === 'summary' && result && (
              <div className="mt-6">
                <div className="bg-[#18180f]/10 rounded-2xl p-4 flex items-center justify-between gap-4 mb-4 border border-[#18180f]/20">
                  <div className="text-center">
                    <div className="text-[10px] uppercase font-black text-[#18180f]/60 mb-1">Rating</div>
                    <div className={`text-xl font-black ${result.rating === 'poor' || result.rating === 'below_avg' ? 'text-red-600' : result.rating === 'excellent' || result.rating === 'good' ? 'text-emerald-600' : 'text-[#18180f]'}`}>{scoreToRating(result.avgScore).label}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] uppercase font-black text-[#18180f]/60 mb-1">Modifier</div>
                    <div className={`text-xl font-black ${result.modifier > 0 ? 'text-emerald-600' : result.modifier < 0 ? 'text-red-600' : 'text-[#18180f]'}`}>{result.modifier > 0 ? `+${(result.modifier*100).toFixed(0)}%` : result.modifier < 0 ? `${(result.modifier*100).toFixed(0)}%` : '0%'}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] uppercase font-black text-[#18180f]/60 mb-1">Final Output</div>
                    <div className="text-xl font-black text-blue-600">+{finalContribution}/d</div>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button onClick={handlePass} className="bg-transparent border-2 border-[#18180f]/20 text-[#18180f]/60 hover:text-[#18180f] hover:border-[#18180f] font-black text-[13px] tracking-[0.15em] uppercase px-6 py-3 rounded-full transition-all">Pass</button>
                  <button onClick={onClose} className="bg-transparent border-2 border-[#18180f]/20 text-[#18180f]/60 hover:text-[#18180f] hover:border-[#18180f] font-black text-[13px] tracking-[0.15em] uppercase px-6 py-3 rounded-full transition-all">Decide Later</button>
                  <button onClick={handleHire} className="bg-emerald-500 hover:bg-emerald-400 text-white shadow-[0_4px_20px_rgba(16,185,129,0.4)] font-black text-[13px] tracking-[0.15em] uppercase px-8 py-3 rounded-full transition-all scale-100 hover:scale-105 active:scale-95">Hire Applicant</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {playerChoices && (
        <div
          className="absolute pointer-events-auto z-10 flex justify-center"
          style={{ bottom: "40px", left: "50%", transform: "translateX(-50%)", width: "90%", maxWidth: "1200px" }}
        >
          <div className="w-full">
            <div className="mb-1.5 ml-1 flex justify-between items-end">
              <span className="bg-white/20 backdrop-blur-sm text-white text-[13px] font-black px-3.5 py-1 rounded-full tracking-wide shadow">
                {name} <span className="opacity-50 font-normal ml-2 text-[10px]">({answers.length}/{questions.length} asked)</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {remaining.map(q => (
                <button
                  key={q.id}
                  onClick={() => handleAsk(q)}
                  className="group w-full text-left rounded-[20px] px-5 py-3 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
                  style={{ background: "#f0ead8" }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[#18180f] font-bold text-[15px] leading-snug pr-2">{q.text}</span>
                    <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform leading-none">›</span>
                  </div>
                  <div className="mt-1">
                    <Tag color="text-zinc-500">{CATEGORY_LABEL[q.category]}</Tag>
                  </div>
                </button>
              ))}
            </div>

            <button
              onClick={handleEndEarly}
              className="w-full text-white/40 hover:text-white/80 text-[10px] font-black tracking-[0.2em] uppercase text-center py-2 transition-colors mt-2 block"
            >
              {remaining.length === 0 ? "[ View Interview Summary ]" : "[ End Interview Early ]"}
            </button>
          </div>
        </div>
      )}

      {/* Close button top right */}
      <div className="absolute top-6 right-6 z-20 pointer-events-auto">
        <button onClick={onClose} className="text-white/50 hover:text-white bg-black/40 hover:bg-black/80 backdrop-blur-md p-3 rounded-full border border-white/10 transition-all shadow-xl">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>

    </div>,
    document.body
  );
}
