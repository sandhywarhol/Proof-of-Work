"use client";

import { usePlayerStore } from "@/store/playerStore";
import careersData from "@/data/careers.json";
import { User, Zap, Briefcase, BookOpen, Store, Heart, Globe, MapPin, Rocket, Volume2, VolumeX, Star, Bell, Settings, Activity, ChevronRight, Moon, Coffee, TrendingUp, Newspaper, Building, Monitor, Wrench } from "lucide-react";
import EventModal from "@/components/dashboard/EventModal";
import CharacterModal from "@/components/dashboard/CharacterModal";
import NetworkModal from "@/components/dashboard/NetworkModal";
import OpportunityBoard from "@/components/dashboard/OpportunityBoard";
import CareerModal from "@/components/dashboard/CareerModal";
import MarketModal from "@/components/dashboard/MarketModal";
import SettingsModal from "@/components/dashboard/SettingsModal";
import NotificationsModal from "@/components/dashboard/NotificationsModal";
import { eventEngine } from "@/services/eventEngine";
import { SupportedLanguage } from "@/types/i18n";
import { t } from "@/utils/i18n";
import { useState, useEffect, useRef } from "react";
import { audioManager } from "@/lib/audioManager";
import WorldNewsFeed from "@/components/dashboard/WorldNewsFeed";
import LocationMap from "@/components/dashboard/LocationMap";
import ProjectModal from "@/components/dashboard/ProjectModal";
import MorningBriefModal from "@/components/dashboard/MorningBriefModal";
import OnboardingModal from "@/components/dashboard/OnboardingModal";
import OnboardingChecklist from "@/components/dashboard/OnboardingChecklist";
import TutorialQuestPanel from "@/components/dashboard/TutorialQuestPanel";
import BankModal from "@/components/dashboard/BankModal";
import StockMarketModal from "@/components/dashboard/StockMarketModal";
import MarketingAgencyModal from "@/components/dashboard/MarketingAgencyModal";
import ElectronicsStoreModal from "@/components/dashboard/ElectronicsStoreModal";
import HomeDepotModal from "@/components/dashboard/HomeDepotModal";
import { useWorldStore } from "@/store/worldStore";
import { useLocationStore } from "@/store/locationStore";
import { useQuestStore } from "@/store/questStore";
import PremiumStoreModal from "@/components/dashboard/PremiumStoreModal";
import { usePrivy } from "@privy-io/react-auth";
import { loadStateFromCloud } from "@/lib/syncEngine";
import DialogueScene from "@/components/dashboard/DialogueScene";
import InvestorPitchOverlay from "@/components/events/InvestorPitchOverlay";
import LocationActivityPanel from "@/components/dashboard/LocationActivityPanel";
import TradingSimulator from "@/components/mini-games/TradingSimulator";
import InboxZero from "@/components/mini-games/InboxZero";
import BlockValidator from "@/components/mini-games/BlockValidator";
import WordScramble from "@/components/mini-games/WordScramble";
import MemoryMatch from "@/components/mini-games/MemoryMatch";
import TapChallenge from "@/components/mini-games/TapChallenge";
import Blackjack from "@/components/mini-games/Blackjack";
import Game2048 from "@/components/mini-games/Game2048";
import MidnightMischief from "@/components/mini-games/MidnightMischief";
import SpeedPitch from "@/components/mini-games/SpeedPitch";
import Bowling from "@/components/mini-games/Bowling";
import BlockDrop from "@/components/mini-games/BlockDrop";
import MiniGolf from "@/components/mini-games/MiniGolf";
import { useEncounterStore } from "@/store/encounterStore";
import { useActivityStore } from "@/store/activityStore";
import { encounterEngine } from "@/services/encounterEngine";
import ProjectEventModal from "@/components/dashboard/ProjectEventModal";
import NpcDialogOverlay from "@/components/dialog/NpcDialogOverlay";
import CompanyStatusBar from "@/components/dashboard/CompanyStatusBar";
import GameOverOverlay from "@/components/dashboard/GameOverOverlay";
import GameWonOverlay from "@/components/dashboard/GameWonOverlay";
import { DailySummaryModal } from "@/components/dashboard/DailySummaryModal";
import { useCompanyStore } from "@/store/companyStore";

// Dream → Goal definitions
const DREAM_GOALS: Record<string, { label: string; target: number; unit: string }> = {
  "Financial Freedom":  { label: "Net Worth Target", target: 1_000_000, unit: "$" },
  "Become Founder":    { label: "Project Revenue",   target: 50_000,    unit: "$" },
  "Become Rich":       { label: "Cash Goal",         target: 500_000,   unit: "$" },
  "Become Creator":    { label: "Reputation Goal",   target: 80,        unit: "REP" },
  "Become Investor":   { label: "Portfolio Value",   target: 100_000,   unit: "$" },
  "Become Famous":     { label: "Reputation Goal",   target: 95,        unit: "REP" },
  "Help Family":       { label: "Savings Goal",      target: 100_000,   unit: "$" },
  "Build Community":   { label: "Reputation Goal",   target: 70,        unit: "REP" },
};

export default function DashboardPage() {
  const { user, authenticated } = usePrivy();
  const {
    identity, stats, skills, opportunities, background, portfolio, marketPrices,
    day, language, setLanguage, advanceDay, triggerEvent, priceHistory,
    activeJobs, rest, doWorkShift
  } = usePlayerStore();
  const { currentWeek, newsFeed } = useWorldStore();
  const { currentLocationId, locations } = useLocationStore();
  const { dailyQuests, completeQuest, claimQuestReward } = useQuestStore();

  const totalSkillLevels = Object.values(skills).reduce((sum, s) => sum + (s.level || 0), 0);
  const playerLevel = Math.max(1, Math.floor(totalSkillLevels / 3) + 1);
  const availableOppCount = Object.values(opportunities).filter(o => o.status === 'Available').length;
  const hasJob = activeJobs.length > 0;
  const currentLocation = locations.find(l => l.id === currentLocationId);

  // Goal progress
  const dream = background?.dream || "None";
  const goalDef = DREAM_GOALS[dream];
  const portfolioValue = Object.entries(portfolio).reduce((sum, [assetId, holding]) => {
    return sum + (marketPrices[assetId] ?? 0) * holding.units;
  }, 0);
  const goalCurrent =
    dream === "Become Investor" ? portfolioValue :
    (dream === "Become Creator" || dream === "Become Famous" || dream === "Build Community") ? stats.reputation :
    stats.money;
  const goalPct = goalDef ? Math.min(100, (goalCurrent / goalDef.target) * 100) : 0;

  const [isCharacterModalOpen, setCharacterModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [careerModalOpen, setCareerModalOpen] = useState(false);
  const [opportunityBoardOpen, setOpportunityBoardOpen] = useState(false);
  const [marketModalOpen, setMarketModalOpen] = useState(false);
  const [networkModalOpen, setNetworkModalOpen] = useState(false);
  const [worldNewsOpen, setWorldNewsOpen] = useState(false);
  const [locationMapOpen, setLocationMapOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);
  const [isStoreModalOpen, setStoreModalOpen] = useState(false);
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [stockMarketModalOpen, setStockMarketModalOpen] = useState(false);
  const [marketingAgencyModalOpen, setMarketingAgencyModalOpen] = useState(false);
  const [electronicsModalOpen, setElectronicsModalOpen] = useState(false);
  const [homeDepotModalOpen, setHomeDepotModalOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(audioManager.getMuteState());

  const { activeEncounter } = useEncounterStore();
  const { openActivityPanel, activeMiniGame, closeMiniGame, closeActivityPanel } = useActivityStore();
  const { gameOver, gameWon } = useCompanyStore();
  const prevEncounterRef = useRef<boolean>(false);

  // Welcome Back / Offline Progression State
  const [offlineReport, setOfflineReport] = useState<{
    elapsedMs: number;
    energyGained: number;
    moneyGained: number;
  } | null>(null);

  useEffect(() => {
    if (authenticated && user?.id) {
      const checkOfflineProgression = async () => {
        const beforeEnergy = usePlayerStore.getState().stats.energy;
        const beforeMoney = usePlayerStore.getState().stats.money;
        const success = await loadStateFromCloud(user.id);
        if (success) {
          const hydratedStore = usePlayerStore.getState();
          const lastSaved = hydratedStore.lastSaved;
          if (lastSaved) {
            const elapsedMs = Date.now() - lastSaved;
            // Trigger offline progression only if away for more than 5 minutes (300,000 ms)
            if (elapsedMs > 300000) {
              // 1. Calculate Energy Recovered (1 Energy per 10 minutes)
              const energyGained = Math.floor(elapsedMs / 600000);
              let newEnergy = beforeEnergy;
              if (energyGained > 0) {
                newEnergy = Math.min(100, hydratedStore.stats.energy + energyGained);
              }

              // 2. Calculate Passive Income from Jobs (10% of hourly wage per hour away, max 12 hours)
              let moneyGained = 0;
              if (hydratedStore.activeJobs && hydratedStore.activeJobs.length > 0) {
                let dailyWage = 0;
                hydratedStore.activeJobs.forEach((jobState: any) => {
                  const jobDef = (careersData as any[]).find((j: any) => j.id === jobState.jobId);
                  if (jobDef) dailyWage += jobDef.dailyIncome.amount;
                });
                const wagePerHour = dailyWage / 24;
                const hoursAway = Math.min(12, elapsedMs / 3600000);
                moneyGained = Math.floor(wagePerHour * hoursAway * 0.1);
              }

              if (energyGained > 0 || moneyGained > 0) {
                // Update player store stats
                usePlayerStore.setState((prev) => ({
                  stats: {
                    ...prev.stats,
                    energy: newEnergy,
                    money: prev.stats.money + moneyGained,
                  },
                  lastSaved: Date.now(),
                }));

                // Open welcome back modal
                setOfflineReport({
                  elapsedMs,
                  energyGained: Math.max(0, newEnergy - beforeEnergy),
                  moneyGained,
                });
              }
            }
          }
        }
      };
      checkOfflineProgression();
    }
  }, [authenticated, user?.id]);

  // Close active mini-game and activity panel whenever the player travels to a new location
  const prevLocationRef = useRef<string>(currentLocationId);
  useEffect(() => {
    closeMiniGame();
    closeActivityPanel();
    
    // Auto-open specific location modals
    if (currentLocationId === 'loc_bank' && prevLocationRef.current !== 'loc_bank') {
      setBankModalOpen(true);
    }
    if (currentLocationId === 'loc_market' && prevLocationRef.current !== 'loc_market') {
      setStockMarketModalOpen(true);
    }
    if (currentLocationId === 'loc_crypto_exchange' && prevLocationRef.current !== 'loc_crypto_exchange') {
      setMarketingAgencyModalOpen(true);
    }
    prevLocationRef.current = currentLocationId;
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLocationId]);

  // Auto-open activity panel when an encounter ends
  useEffect(() => {
    const wasActive = prevEncounterRef.current;
    const isActive  = !!activeEncounter;
    if (wasActive && !isActive && !activeMiniGame) {
      setTimeout(() => openActivityPanel(), 450);
    }
    prevEncounterRef.current = isActive;
  }, [activeEncounter, activeMiniGame, openActivityPanel]);

  // Spontaneous encounters while idling in a location
  useEffect(() => {
    const isAnyModalOpen = isCharacterModalOpen || projectModalOpen || careerModalOpen || 
      opportunityBoardOpen || marketModalOpen || networkModalOpen || worldNewsOpen || 
      locationMapOpen || settingsModalOpen || notificationsModalOpen || isStoreModalOpen || bankModalOpen || stockMarketModalOpen || marketingAgencyModalOpen || 
      !!activeEncounter || !!activeMiniGame;

    if (isAnyModalOpen) return;

    const interval = setInterval(() => {
      const currentDay = usePlayerStore.getState().day;
      encounterEngine.rollForEncounter(currentLocationId, currentDay);
    }, 12000); // Check every 12 seconds

    return () => clearInterval(interval);
  }, [
    currentLocationId, isCharacterModalOpen, projectModalOpen, careerModalOpen,
    opportunityBoardOpen, marketModalOpen, networkModalOpen, worldNewsOpen,
    locationMapOpen, settingsModalOpen, notificationsModalOpen, isStoreModalOpen,
    activeEncounter, activeMiniGame
  ]);

  useEffect(() => {
    const bgmMap: Record<string, string> = {
      loc_home: "/audio/bgm/home-lofi.mp3",
      loc_cafe: "/audio/bgm/cafe-chill.mp3",
      loc_workspace: "/audio/bgm/office-focus.mp3",
      loc_web3_hub: "/audio/bgm/downtown-ambient.mp3",
    };
    audioManager.playBGM(bgmMap[currentLocationId] ?? "/audio/bgm/home-lofi.mp3");
  }, [currentLocationId]);

  const handleToggleMute = () => setIsMuted(audioManager.toggleMute());

  const handleAdvanceDay = () => {
    advanceDay();
    const state = usePlayerStore.getState();
    const randomEvent = eventEngine.getRandomEvent(state);
    if (randomEvent) triggerEvent(randomEvent);
  };

  const levelTitles = ["","Novice","Apprentice","Developer","Builder","Hacker","Operator","Founder","Visionary","Legend","Proof of Work"];
  const levelTitle = levelTitles[Math.min(playerLevel, 10)] || "Legend";

  // Dynamic background: each location has its own image, falls back to homepage
  const locationBg = currentLocation?.backgroundImage ?? encounterEngine.getLocationBackground(currentLocationId);

  const isDialogueActive = !!activeEncounter || bankModalOpen || stockMarketModalOpen || marketingAgencyModalOpen || electronicsModalOpen || homeDepotModalOpen;

  return (
    <div className="min-h-screen w-full relative overflow-hidden font-sans select-none bg-black">
      {/* Background Image Layer */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-all duration-1000 z-0 ${isDialogueActive ? 'blur-md scale-[1.02]' : 'scale-100'}`}
        style={{ backgroundImage: `url('${locationBg}'), url('/images/Background/homepage.png')` }}
      />

      {/* Vignette overlay — lighter so background is clearly readable */}
      <div className={`absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/65 pointer-events-none z-0 transition-all duration-1000 ${isDialogueActive ? 'opacity-80' : 'opacity-100'}`} />
      <div className={`absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-black/35 pointer-events-none z-0 transition-all duration-1000 ${isDialogueActive ? 'opacity-80' : 'opacity-100'}`} />

      {/* Modals */}
      <EventModal />
      <DialogueScene />
      <InvestorPitchOverlay />
      <TradingSimulator />
      <InboxZero />
      <BlockValidator />
      <WordScramble />
      <MemoryMatch />
      <TapChallenge />
      <Blackjack />
      <Game2048 />
      <MidnightMischief />
      <SpeedPitch />
      <Bowling />
      <BlockDrop />
      <MiniGolf />
      <CharacterModal isOpen={isCharacterModalOpen} onClose={() => setCharacterModalOpen(false)} />
      <ProjectModal isOpen={projectModalOpen} onClose={() => setProjectModalOpen(false)} />
      <CareerModal isOpen={careerModalOpen} onClose={() => setCareerModalOpen(false)} />
      <OpportunityBoard isOpen={opportunityBoardOpen} onClose={() => setOpportunityBoardOpen(false)} />
      <MarketModal isOpen={marketModalOpen} onClose={() => setMarketModalOpen(false)} />
      <NetworkModal isOpen={networkModalOpen} onClose={() => setNetworkModalOpen(false)} />
      <WorldNewsFeed isOpen={worldNewsOpen} onClose={() => setWorldNewsOpen(false)} />
      <LocationMap isOpen={locationMapOpen} onClose={() => setLocationMapOpen(false)} />
      <SettingsModal isOpen={settingsModalOpen} onClose={() => setSettingsModalOpen(false)} />
      <NotificationsModal isOpen={notificationsModalOpen} onClose={() => setNotificationsModalOpen(false)} />
      <MorningBriefModal />
      <OnboardingModal />
      <PremiumStoreModal isOpen={isStoreModalOpen} onClose={() => setStoreModalOpen(false)} />
      <BankModal isOpen={bankModalOpen} onClose={() => setBankModalOpen(false)} />
      <StockMarketModal isOpen={stockMarketModalOpen} onClose={() => setStockMarketModalOpen(false)} />
      <MarketingAgencyModal isOpen={marketingAgencyModalOpen} onClose={() => setMarketingAgencyModalOpen(false)} />
      <ElectronicsStoreModal isOpen={electronicsModalOpen} onClose={() => setElectronicsModalOpen(false)} />
      <HomeDepotModal isOpen={homeDepotModalOpen} onClose={() => setHomeDepotModalOpen(false)} />

      {/* Renders if there are events in the queue */}
      <ProjectEventModal />

      {/* NPC Dialog System — renders when a dialog is active or pending */}
      <NpcDialogOverlay />

      {/* Game arc overlays */}
      {gameOver && <GameOverOverlay />}
      {gameWon  && <GameWonOverlay />}

      {/* Daily summary — appears after each day advance */}
      <DailySummaryModal />

      {/* Day 1 getting-started checklist */}
      <OnboardingChecklist />

      {/* Tutorial quests — first-time player only, Days 1-14 */}
      <TutorialQuestPanel />

      {/* ── TOP HUD ── */}
      <div className="absolute top-0 left-0 right-0 z-20 pointer-events-none">
        <div className="flex items-center justify-between px-6 py-3 bg-black/50 backdrop-blur-2xl border-b border-white/[0.07]">

          {/* LEFT: Profile */}
          <div className="pointer-events-auto flex items-center gap-3">
            <button
              onClick={() => setCharacterModalOpen(true)}
              className="group relative w-12 h-12 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/25 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.1),0_4px_20px_rgba(0,0,0,0.35)] rounded-xl overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95 shrink-0 cursor-pointer"
            >
              {/* Shiny Reflection Sweep */}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/[0.15] to-transparent transition-transform duration-1000 ease-out pointer-events-none z-10" />
              
              {identity.avatarUrl
                ? <img src={identity.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                : <User size={24} className="text-zinc-400 m-auto mt-3" />}
              <div className="absolute bottom-0 w-full bg-black/85 text-[8px] font-black text-amber-400 tracking-widest text-center py-0.5 z-20">
                LV.{playerLevel}
              </div>
            </button>
            <div>
              <div className="text-white font-bold text-sm tracking-wide leading-tight">{identity.name || "Player"}</div>
              <div className="text-zinc-500 text-[10px] font-bold tracking-widest uppercase">{levelTitle}</div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[9px] font-black text-white/50 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded tracking-widest">DAY {day}</span>
                <span className="text-[9px] font-black text-blue-400/80 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded tracking-widest">WK {currentWeek}</span>
                <span className="text-[9px] text-zinc-500 flex items-center gap-1">
                  <MapPin size={9} />{currentLocation?.name.en || "—"}
                </span>
              </div>
            </div>
          </div>

          {/* CENTER: Key Stats */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            {/* Energy */}
            <div className="flex flex-col items-center bg-black/40 border border-white/[0.07] rounded-xl px-4 py-2 min-w-[90px]">
              <div className="flex items-center gap-1.5 mb-1">
                <Zap size={12} className="text-yellow-400" />
                <span className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">Energy</span>
              </div>
              <div className="text-base font-black text-yellow-400 leading-none">{stats.energy}<span className="text-zinc-600 text-xs font-normal">/100</span></div>
              <div className="w-full h-0.5 bg-white/5 rounded-full mt-1.5 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-yellow-500 to-amber-400 transition-all" style={{ width: `${stats.energy}%` }} />
              </div>
            </div>

            {/* Money */}
            <div className="flex flex-col items-center bg-black/40 border border-white/[0.07] rounded-xl px-4 py-2 min-w-[110px]">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] text-emerald-400 font-black">$</span>
                <span className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">Capital</span>
              </div>
              <div className="text-base font-black text-emerald-400 leading-none">
                {stats.money >= 1_000_000
                  ? `$${(stats.money/1_000_000).toFixed(2)}M`
                  : stats.money >= 1000
                  ? `$${(stats.money/1000).toFixed(1)}K`
                  : `$${Math.floor(stats.money)}`}
              </div>
              <div className="text-[8px] text-zinc-600 mt-1">
                {stats.money >= 0 ? "Solvent" : "Debt"}
              </div>
            </div>

            {/* Health */}
            <div className="flex flex-col items-center bg-black/40 border border-white/[0.07] rounded-xl px-4 py-2 min-w-[80px]">
              <div className="flex items-center gap-1.5 mb-1">
                <Heart size={10} className="text-rose-400" />
                <span className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">Health</span>
              </div>
              <div className={`text-base font-black leading-none ${stats.health > 60 ? 'text-rose-400' : 'text-red-500'}`}>{stats.health}</div>
              <div className="w-full h-0.5 bg-white/5 rounded-full mt-1.5 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-all" style={{ width: `${stats.health}%` }} />
              </div>
            </div>

            {/* Stress */}
            <div className="flex flex-col items-center bg-black/40 border border-white/[0.07] rounded-xl px-4 py-2 min-w-[80px]">
              <div className="flex items-center gap-1.5 mb-1">
                <Activity size={10} className="text-purple-400" />
                <span className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">Stress</span>
              </div>
              <div className={`text-base font-black leading-none ${stats.stress < 50 ? 'text-purple-400' : 'text-orange-400'}`}>{stats.stress}<span className="text-zinc-600 text-xs font-normal">%</span></div>
              <div className="w-full h-0.5 bg-white/5 rounded-full mt-1.5 overflow-hidden">
                <div className={`h-full transition-all ${stats.stress > 70 ? 'bg-red-500' : 'bg-purple-500'}`} style={{ width: `${stats.stress}%` }} />
              </div>
            </div>

            {/* Diamonds */}
            <button
              onClick={() => setStoreModalOpen(true)}
              className="group relative overflow-hidden flex flex-col items-center bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/25 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.1),0_4px_20px_rgba(0,0,0,0.35)] rounded-xl px-4 py-2 min-w-[80px] cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
            >
              {/* Shiny Reflection Sweep */}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/[0.12] to-transparent transition-transform duration-1000 ease-out pointer-events-none z-10" />

              <div className="flex items-center gap-1.5 mb-1 z-0">
                <Star size={10} className="text-amber-400 fill-amber-400 animate-pulse" />
                <span className="text-[9px] text-amber-500 font-black uppercase tracking-widest">Gems</span>
              </div>
              <div className="text-base font-black text-amber-400 leading-none z-0">{stats.diamonds ?? 0}</div>
              <div className="text-[8px] text-amber-600/70 mt-1 z-0">Premium</div>
            </button>
          </div>

          {/* RIGHT: Controls */}
          <div className="pointer-events-auto flex items-center gap-2">
            <div className="flex items-center bg-black/40 border border-white/[0.07] rounded-xl px-3 h-9">
              <Globe size={13} className="text-zinc-500 mr-1.5" />
              <select
                value={language}
                onChange={e => setLanguage(e.target.value as SupportedLanguage)}
                className="bg-transparent text-white text-xs font-bold outline-none cursor-pointer appearance-none w-14"
              >
                <option value="en" className="bg-zinc-900">EN</option>
                <option value="id" className="bg-zinc-900">ID</option>
                <option value="zh" className="bg-zinc-900">中文</option>
                <option value="ja" className="bg-zinc-900">日本語</option>
                <option value="ko" className="bg-zinc-900">한국어</option>
                <option value="ru" className="bg-zinc-900">RU</option>
              </select>
            </div>
            <HudIcon onClick={handleToggleMute}>
              {isMuted ? <VolumeX size={15} className="text-zinc-600" /> : <Volume2 size={15} />}
            </HudIcon>
            <HudIcon onClick={() => setNotificationsModalOpen(true)}>
              <Bell size={15} />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full" />
            </HudIcon>
            <HudIcon onClick={() => setSettingsModalOpen(true)}>
              <Settings size={15} />
            </HudIcon>
          </div>
        </div>

        {/* Company Arc Status Bar */}
        <CompanyStatusBar />

        {/* Market Ticker */}
        <div className="flex items-center bg-black/30 backdrop-blur-sm border-b border-white/[0.04] py-1.5 px-0 overflow-hidden relative">
          <div className="absolute left-0 z-10 bg-black/50 backdrop-blur-md h-full flex items-center px-5 border-r border-white/10 shadow-[20px_0_20px_rgba(0,0,0,0.5)]">
            <span className="text-[9px] font-black tracking-widest text-blue-400 uppercase">Markets</span>
          </div>
          <div className="flex items-center pl-32 overflow-hidden mask-image-linear">
            <div className="animate-marquee gap-8 pr-8">
              {Object.entries(marketPrices).map(([assetId, price]) => {
                const hist = priceHistory[assetId] ?? [price];
                const prev = hist.length >= 2 ? hist[hist.length - 2] : price;
                const pct = ((price - prev) / prev) * 100;
                const isUp = pct >= 0;
                const ticker = assetId.replace('asset_', '').toUpperCase();
                return (
                  <div key={assetId} className="flex items-center gap-1.5 shrink-0">
                    <span className="text-zinc-500 text-[10px] font-black tracking-widest">{ticker}</span>
                    <span className="text-white text-[10px] font-bold">
                      {price >= 1000 ? `$${price.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : price >= 1 ? `$${price.toFixed(2)}` : `$${price.toFixed(4)}`}
                    </span>
                    <span className={`text-[9px] font-bold ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>{isUp ? '▲' : '▼'}{Math.abs(pct).toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
            <div className="animate-marquee gap-8 pr-8" aria-hidden="true">
              {Object.entries(marketPrices).map(([assetId, price]) => {
                const hist = priceHistory[assetId] ?? [price];
                const prev = hist.length >= 2 ? hist[hist.length - 2] : price;
                const pct = ((price - prev) / prev) * 100;
                const isUp = pct >= 0;
                const ticker = assetId.replace('asset_', '').toUpperCase();
                return (
                  <div key={`${assetId}-dup`} className="flex items-center gap-1.5 shrink-0">
                    <span className="text-zinc-500 text-[10px] font-black tracking-widest">{ticker}</span>
                    <span className="text-white text-[10px] font-bold">
                      {price >= 1000 ? `$${price.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : price >= 1 ? `$${price.toFixed(2)}` : `$${price.toFixed(4)}`}
                    </span>
                    <span className={`text-[9px] font-bold ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>{isUp ? '▲' : '▼'}{Math.abs(pct).toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── LEFT SIDEBAR ── */}
      <div className="absolute left-5 top-1/2 -translate-y-1/2 z-10 pointer-events-auto flex flex-col gap-2">
        {/* Activities — pinned at top of sidebar */}
        <NavBtn icon={<TrendingUp size={18} />} label="Activities" onClick={openActivityPanel} accent="emerald" />
        <div className="h-px bg-white/[0.06] mx-2 my-0.5" />

        {/* Group 1: Work & Economy */}
        <NavBtn icon={<Rocket size={18} />} label="Projects" onClick={() => setProjectModalOpen(true)} accent="orange" />
        <NavBtn icon={<Briefcase size={18} />} label="Career" onClick={() => setCareerModalOpen(true)} accent="blue" />
        <NavBtn icon={<BookOpen size={18} />} label="Opps" onClick={() => setOpportunityBoardOpen(true)} badge={availableOppCount > 0 ? String(availableOppCount) : undefined} accent="emerald" />
        <NavBtn icon={<Store size={18} />} label="Market" onClick={() => { setMarketModalOpen(true); useQuestStore.getState().completeQuestByCategory('Opportunity'); }} accent="cyan" />

        {/* Divider */}
        <div className="h-px bg-white/[0.06] mx-2 my-1" />

        {/* Group 3: Life & World */}
        <NavBtn icon={<Heart size={18} />} label="Network" onClick={() => setNetworkModalOpen(true)} accent="rose" />
        <NavBtn icon={<Newspaper size={18} />} label="News" onClick={() => setWorldNewsOpen(true)} badge={newsFeed.length > 0 ? "!" : undefined} accent="purple" />
        <NavBtn icon={<MapPin size={18} />} label="Map" onClick={() => setLocationMapOpen(true)} accent="teal" />
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="absolute right-5 top-[135px] bottom-[30px] w-[300px] z-10 pointer-events-auto flex flex-col gap-3">

        {/* Upper Content Group */}
        <div className="flex-1 flex flex-col gap-3 overflow-hidden">
          {/* Goal Progress Card */}
        {goalDef && dream !== "None" && (
          <div className="bg-black/40 backdrop-blur-2xl rounded-2xl border border-white/[0.08] p-4 shrink-0">
            <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1">Your Dream</div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-black text-white tracking-tight">{dream}</div>
              <div className="text-xs font-bold text-amber-400">
                {goalDef.unit === "$"
                  ? `$${goalCurrent >= 1000 ? (goalCurrent/1000).toFixed(0)+'K' : Math.floor(goalCurrent)} / $${goalDef.target >= 1_000_000 ? (goalDef.target/1_000_000)+'M' : (goalDef.target/1000)+'K'}`
                  : `${Math.floor(goalCurrent)} / ${goalDef.target} ${goalDef.unit}`}
              </div>
            </div>
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-600 to-amber-400 transition-all duration-700 rounded-full" style={{ width: `${goalPct}%` }} />
            </div>
            <div className="text-right text-[9px] text-amber-500/60 font-bold mt-1">{goalPct.toFixed(1)}%</div>
          </div>
        )}

        {/* Daily Agenda */}
        <div className="flex-initial max-h-full bg-black/40 backdrop-blur-2xl rounded-2xl border border-white/[0.08] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between shrink-0">
            <div>
              <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Daily Agenda</div>
              <div className="text-sm font-black text-white mt-0.5">Day {day}</div>
            </div>
            <Activity size={16} className="text-emerald-400" />
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
            {dailyQuests.length === 0 ? (
              <div className="text-center py-8 opacity-40">
                <Activity size={28} className="mx-auto mb-2 text-zinc-600" />
                <div className="text-xs text-zinc-500">Advance day to receive quests</div>
              </div>
            ) : (
              dailyQuests.map((quest) => {
                const canClaim = quest.isCompleted && !quest.isClaimed;
                const handleClick = () => {
                  if (canClaim) {
                    claimQuestReward(quest.id);
                    const store = usePlayerStore.getState();
                    if (quest.reward.money) store.modifyMoney(quest.reward.money);
                    if (quest.reward.energy) store.modifyEnergy(quest.reward.energy);
                    if (quest.reward.reputation) store.updateStats({ reputation: Math.max(0, Math.min(100, store.stats.reputation + quest.reward.reputation)) });
                    if (quest.reward.skillXp) store.gainSkillXp(quest.reward.skillXp.skillId, quest.reward.skillXp.amount);
                  }
                };
                return (
                  <div
                    key={quest.id}
                    onClick={handleClick}
                    className={`rounded-xl border p-3 transition-all group ${
                      canClaim ? 'cursor-pointer' : 'cursor-default'
                    } ${
                      quest.isClaimed
                        ? 'bg-white/[0.02] border-white/[0.04] opacity-40'
                        : quest.isCompleted
                        ? 'bg-emerald-500/5 border-emerald-500/20 hover:bg-emerald-500/10'
                        : 'bg-white/[0.03] border-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-0.5">{quest.category}</div>
                        <div className={`text-xs font-bold leading-snug truncate ${
                          quest.isClaimed ? 'line-through text-zinc-600'
                          : quest.isCompleted ? 'text-emerald-400'
                          : 'text-white/80'
                        }`}>{quest.title[language as 'en'] || quest.title.en}</div>
                      </div>
                      <div className={`shrink-0 text-[9px] font-black px-2 py-1 rounded-lg transition-all ${
                        quest.isClaimed ? 'bg-white/5 text-zinc-600'
                        : quest.isCompleted ? 'bg-emerald-500 text-black group-hover:shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                        : 'bg-white/5 text-zinc-500'
                      }`}>
                        {quest.isClaimed ? '✓' : quest.isCompleted ? 'CLAIM' : `${quest.progress}/${quest.target}`}
                      </div>
                    </div>
                    {!quest.isClaimed && (
                      <div className="flex items-center justify-between">
                        <div className="flex-1 h-0.5 bg-white/5 rounded-full overflow-hidden mr-2">
                          <div className={`h-full transition-all ${quest.isCompleted ? 'bg-emerald-500 w-full' : 'w-0'}`} />
                        </div>
                        <div className="text-[9px] font-black text-emerald-500/70 tracking-wide">
                          {quest.reward.money ? `+$${quest.reward.money}` : quest.reward.energy ? `+${quest.reward.energy} NRG` : '+ XP'}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Daily Actions (Footer inside Daily Agenda) */}
          <div className="px-4 py-3 border-t border-white/[0.06] bg-white/[0.01] flex flex-col gap-2 shrink-0">
            <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest flex justify-between items-center">
              <span>Daily Actions</span>
              <span className="flex items-center gap-1 text-zinc-400">
                <TrendingUp size={10} className="text-blue-400" /> Rep: {stats.reputation}
              </span>
            </div>
            
            <div className="flex gap-2">
              {/* Rest */}
              <button
                onClick={rest}
                disabled={stats.energy >= 90}
                className="flex-1 flex items-center justify-center gap-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 disabled:opacity-20 disabled:cursor-not-allowed border border-indigo-500/20 text-indigo-300 py-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                <Moon size={11} /> Rest (+30)
              </button>

              {/* Work Shift */}
              <button
                onClick={doWorkShift}
                disabled={!hasJob || stats.energy < 15}
                className="flex-1 flex items-center justify-center gap-1.5 bg-blue-500/10 hover:bg-blue-500/20 disabled:opacity-20 disabled:cursor-not-allowed border border-blue-500/20 text-blue-300 py-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                <Coffee size={11} /> {hasJob ? "Work (-15)" : "No Job"}
              </button>
            </div>
          </div>
        </div>

        {/* Location Activity Panel (Moved here) */}
        <LocationActivityPanel 
          onOpenBank={() => setBankModalOpen(true)}
          onOpenElectronics={() => setElectronicsModalOpen(true)}
          onOpenHomeDepot={() => setHomeDepotModalOpen(true)}
        />
      </div>

      {/* RIGHT: Advance Day */}
      <button
        onClick={handleAdvanceDay}
        className="w-full shrink-0 group relative flex items-center justify-between bg-gradient-to-br from-amber-500/10 via-black/80 to-amber-900/30 hover:from-amber-400/20 hover:to-amber-800/40 border border-amber-500/30 hover:border-amber-400/60 rounded-2xl px-6 py-4 shadow-[0_0_40px_rgba(217,119,6,0.2)] hover:shadow-[0_0_60px_rgba(251,191,36,0.3)] backdrop-blur-xl transition-all duration-300 cursor-pointer overflow-hidden scale-100 hover:scale-105 active:scale-95"
      >
        {/* Shiny reflection sweep */}
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-amber-200/10 to-transparent transition-transform duration-1000 ease-out pointer-events-none" />
        
        <div className="relative text-left">
          <div className="text-[9px] text-amber-500/80 font-black uppercase tracking-[0.3em] mb-0.5">Day {day} Complete</div>
          <div className="text-lg font-black text-white tracking-tight drop-shadow-lg">{t('advanceDay', language)}</div>
        </div>
        
        <div className="relative bg-gradient-to-br from-amber-400 to-amber-600 text-black w-10 h-10 rounded-full flex items-center justify-center group-hover:translate-x-1 shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-transform shrink-0">
          <ChevronRight size={20} strokeWidth={3} />
        </div>
      </button>
    </div>

    {/* ── WELCOME BACK MODAL ── */}
    {offlineReport && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
        <div className="w-full max-w-md bg-zinc-900/90 border border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden text-center flex flex-col items-center">
          {/* Glowing background */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-[60px] pointer-events-none"></div>
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-[60px] pointer-events-none"></div>

          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black shadow-lg shadow-amber-500/20 mb-4 animate-bounce">
            <Star size={32} className="fill-current animate-pulse" />
          </div>

          <h2 className="text-2xl font-black text-white uppercase tracking-widest mb-1">Welcome Back!</h2>
          <p className="text-xs text-zinc-400 mb-6">
            You were away for{" "}
            <span className="text-amber-400 font-bold">
              {Math.floor(offlineReport.elapsedMs / 3600000)}h{" "}
              {Math.floor((offlineReport.elapsedMs % 3600000) / 60000)}m
            </span>.
          </p>

          <div className="w-full space-y-3 mb-8">
            {/* Energy Recovered */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/[0.05]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                  <Zap size={18} className="text-yellow-400 fill-yellow-400/20" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-white/80">Energy Recovered</div>
                  <div className="text-[10px] text-zinc-500">Offline rest buff</div>
                </div>
              </div>
              <div className="text-sm font-black text-yellow-400">+{offlineReport.energyGained} NRG</div>
            </div>

            {/* Offline Stipend */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/[0.05]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center">
                  <Briefcase size={18} className="text-blue-400" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-white/80">Offline Stipend</div>
                  <div className="text-[10px] text-zinc-500">Passive job earnings</div>
                </div>
              </div>
              <div className="text-sm font-black text-emerald-400">+{offlineReport.moneyGained > 0 ? `$${offlineReport.moneyGained}` : '$0'}</div>
            </div>
          </div>

          <button
            onClick={() => setOfflineReport(null)}
            className="w-full bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-black font-black uppercase tracking-widest py-4 rounded-2xl text-xs transition-all shadow-[0_0_20px_rgba(245,158,11,0.3)] cursor-pointer"
          >
            Resume Life
          </button>
        </div>
      </div>
    )}
    </div>
  );
}

// ── Sub-components ──

function HudIcon({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="relative w-9 h-9 bg-black/40 hover:bg-white/[0.07] border border-white/[0.07] hover:border-white/15 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white transition-all cursor-pointer"
    >
      {children}
    </button>
  );
}

function NavBtn({ icon, label, badge, onClick }: {
  icon: React.ReactNode; label: string; badge?: string; onClick?: () => void; accent?: string;
}) {
  return (
    <button
      onClick={onClick}
      className="group relative w-[72px] h-[72px] flex flex-col items-center justify-center gap-1.5 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer z-10"
    >
      {/* Background with glassmorphism and overflow hidden for the sweep */}
      <div className="absolute inset-0 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/25 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.1),0_4px_20px_rgba(0,0,0,0.35)] rounded-xl overflow-hidden z-0">
        {/* Shiny Reflection Sweep */}
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/[0.12] to-transparent transition-transform duration-1000 ease-out pointer-events-none" />
      </div>
      
      <div className="text-zinc-400 group-hover:text-white group-hover:scale-110 transition-all duration-300 z-10">
        {icon}
      </div>
      <span className="text-[10px] font-black text-zinc-500 group-hover:text-zinc-200 tracking-[0.05em] uppercase transition-colors z-10 text-center leading-tight">
        {label}
      </span>
      
      {badge && (
        <span className="absolute -top-1.5 -right-1.5 bg-zinc-800 text-white border border-white/20 text-[9px] px-2 py-0.5 rounded-full font-black shadow-[0_0_10px_rgba(255,255,255,0.2)] z-20">
          {badge}
        </span>
      )}
    </button>
  );
}
