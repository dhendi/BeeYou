import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  MessageSquare, 
  Calendar, 
  Compass, 
  CheckCircle2, 
  Smile, 
  Home, 
  Star, 
  AlertCircle, 
  ArrowRight,
  Volume2,
  Wind,
  Sun,
  Heart,
  Moon,
  Pill,
  BookOpen,
  HeartPulse,
  SlidersHorizontal,
  Check,
  Clock,
  Palette,
  Shield,
  RotateCcw,
  HelpCircle,
  Link as LinkIcon,
  Lock,
  Crown,
  Wifi,
  WifiOff
} from 'lucide-react';
import { 
  playChime,
  isDeviceEntitledToPremiumVoices,
  getLocalCacheOnly,
  getTtsCacheKey,
  getTtsStreamUrl,
} from '../utils/audio';
import { prewarmPhrases } from '../utils/audio/speech';
import { setActiveDeviceView } from '../services/authService';
import { resolveAacImageUrl } from '../services/symbolService';
import { DashboardWidgetId, AACItem, VisualScheduleStep, Routine } from '../types';
import { isWidgetAvailable } from '../data/navigation';
import { ContextualHelpButton } from './ContextualHelpButton';
import {
  FidgetBubblesSticker,
  CountdownTimerSticker,
  ToothbrushSticker,
  ReadingBookSticker,
  SpoonSticker,
  MedicationSticker,
  IdCardSticker,
  ThermometerSticker,
  DecisionWheelSticker,
  MoodJournalSticker,
  BeeMascotSticker,
  QuickPhrasesSticker,
  FavQuietBreakSticker,
  FavHelpSosSticker,
  PlansChangeStorySticker,
  RoutineStickerIcon,
  OutdoorSunSticker,
  TurtleLilyPadsSticker,
  TurtleWelcomeSignSticker,
  TurtleArchedBridgeSticker,
  TurtleSeedlingSticker,
  DinoRexSticker,
} from './icons/JournalStickers';
import { getCurrentTimeRoutine } from '../utils/routineTimeHelper';
import { CaregiverLockShield } from './CaregiverLockShield';
import { getPersonaLabel, getPersonaTokens } from '../utils/personaHelpers';
import { AccessibleTile } from './common/AccessibleTile';
import { getGrammaticalCategoryLabel } from '../utils/aacHelpers';
import { t } from '../services/translator';
import { getThemeWidgetStyles, getThemeFloatingNavStyles } from '../utils/themeWidgetHelper';
import { getThemeIcon } from '../data/themesData';
import { AppTheme } from '../types';

const IconLibraryModal = React.lazy(() => import('./common/IconLibraryModal').then((m) => ({ default: m.IconLibraryModal })));

export interface ChildHomeViewProps {
  previewTheme?: AppTheme;
}

export const ChildHomeView: React.FC<ChildHomeViewProps> = ({ previewTheme }) => {
  const [showMascotIconPicker, setShowMascotIconPicker] = useState(false);
  const {
    settings,
    childProfile,
    setChildView,
    plansChanged,
    setShowPlansChangedModal,
    showMorningBrief,
    setShowMorningBrief,
    setShowCaregiverModal,
    setShowCaregiverAlertModal,
    routines,
    adventures,
    quickPhrases,
    speak,
    setShowCopingToolkit,
    activeTheme,
    setShowThemeModal,
    enabledFeatures,
    userAgeGroup,
    userPersona,
    setShowAboutMeModal,
    medications,
    takeMedicationDose,
    setShowMedicationModal,
    moodJournalEntries,
    setShowMoodJournalModal,
    setShowFivePointModal,
    setShowPassportModal,
    setShowSpoonModal,
    setShowPieTimerModal,
    setShowDecisionWheelModal,
    setShowFidgetModal,
    getTodaySpoonEntry,
    dashboardWidgets,
    setShowDashboardCustomizer,
    updateRoutine,
    updateTheme,
    isPremium,
    triggerUpgrade,
    setShowPinModal,
    connectionStatus,
    isCaregiverConnected,
    setShowAccessibilityModal,
    activeRoutineTimer,
    startRoutineTimer,
    toggleRoutineTimerPlayPause,
    advanceRoutineTimerStep,
    resetRoutine,
  } = useApp();

  const currentTheme = previewTheme || activeTheme;
  const themeStyles = getThemeWidgetStyles(currentTheme);
  const navStyles = getThemeFloatingNavStyles(currentTheme);
  const isTurtleTheme = currentTheme?.category === 'turtle' || currentTheme?.id === 'theme-turtle';
  const isDinoTheme = currentTheme?.category === 'dinosaur' || currentTheme?.id === 'theme-dino';
  const isFrogTheme = currentTheme?.category === 'frog' || currentTheme?.id === 'theme-frog';

  const isTeenOrAdult = userAgeGroup === 'teen' || userAgeGroup === 'adult';
  const latestMoodEntry = moodJournalEntries[0];
  const todaySpoonEntry = getTodaySpoonEntry();

  const currentRoutine = getCurrentTimeRoutine(routines) || routines[0];
  const nextStep = currentRoutine?.steps.find((s) => !s.completed);
  const todaysAdventure = adventures[0];

  // 9 Core Tactile AAC Communication Phrases for the Home Board
  const TACTILE_AAC_TILES = [
    {
      id: 'tactile-food',
      label: 'I want food',
      speechText: 'I want food',
      emoji: '',
      symbolId: 'food',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'noun' as const,
      category: 'food' as const,
    },
    {
      id: 'tactile-drinks',
      label: 'I want a drink',
      speechText: 'I want a drink',
      emoji: '',
      symbolId: 'drink',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'noun' as const,
      category: 'drinks' as const,
    },
    {
      id: 'tactile-play',
      label: 'I want to play',
      speechText: 'I want to play',
      emoji: '',
      symbolId: 'play_,_to',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'noun' as const,
      category: 'activities' as const,
    },
    {
      id: 'tactile-places',
      label: 'Go somewhere',
      speechText: 'Go somewhere',
      emoji: '',
      symbolId: 'house',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'noun' as const,
      category: 'places' as const,
    },
    {
      id: 'tactile-feelings',
      label: 'How I feel',
      speechText: 'How I feel',
      emoji: '',
      symbolId: 'happy_man',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'noun' as const,
      category: 'feelings' as const,
    },
    {
      id: 'tactile-break',
      label: 'I need a break',
      speechText: 'I need a break',
      emoji: '',
      symbolId: 'break_,_to',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'subject' as const,
      category: 'core' as const,
    },
    {
      id: 'tactile-want',
      label: 'I want this',
      speechText: 'I want this',
      emoji: '',
      symbolId: 'want_,_to',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'verb' as const,
      category: 'core' as const,
    },
    {
      id: 'tactile-help',
      label: 'I need help',
      speechText: 'I need help',
      emoji: '',
      symbolId: 'help_,_to',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'emergency' as const,
      category: 'core' as const,
    },
    {
      id: 'tactile-stop',
      label: 'Please stop',
      speechText: 'Please stop',
      emoji: '',
      symbolId: 'backstop',
      bgTone: 'bg-[#FCF9F2]',
      colorType: 'adjective' as const,
      category: 'core' as const,
    },
  ];

  const isEntitled = Boolean(isPremium || isDeviceEntitledToPremiumVoices());

  useEffect(() => {
    const isAacActive = enabledFeatures?.aacCommunication !== false && enabledFeatures?.aac !== false;
    if (!isAacActive) return;

    // Silently pre-warm the 9 core tactile homepage phrases on idle priority so clicks are 0ms instant (Plus personas only)
    const personaToUse = !isEntitled ? 'system' : (settings?.voicePersona || 'system');
    if (personaToUse === 'system') return;
    const lang = settings?.language || 'en';
    const phrases = TACTILE_AAC_TILES.map((tile) => t(tile.speechText || tile.label));

    // Eagerly populate RAM memory cache from local CacheStorage for 0ms instant taps
    phrases.forEach((phrase) => {
      const cacheKey = getTtsCacheKey(personaToUse, lang, phrase);
      const streamUrl = getTtsStreamUrl(personaToUse, lang, phrase);
      getLocalCacheOnly(streamUrl, cacheKey).catch(() => {});
    });

    prewarmPhrases(phrases, personaToUse, lang);
  }, [settings?.voicePersona, settings?.language, isPremium, isEntitled, enabledFeatures?.aacCommunication, enabledFeatures?.aac]);

  const [lastSpokenPhrase, setLastSpokenPhrase] = useState<string | null>(null);

  const handleTactileTileClick = (tile: typeof TACTILE_AAC_TILES[0]) => {
    const speech = t(tile.speechText || tile.label);
    setLastSpokenPhrase(speech);
    playChime('tap');
    // Immediately speak the communicative phrase aloud on the spot with force override
    const tTap = performance.now();
    speak(speech, { force: true, gestureTime: tTap });
  };

  const isWidgetEnabled = (id: string) => {
    return dashboardWidgets?.some((w) => w.id === id && w.enabled) ?? false;
  };

  const enabledWidgets = dashboardWidgets.filter(
    (w) => w.enabled && isWidgetAvailable(w.id, enabledFeatures)
  );


  // Routine Schedule Handlers & Step Timer Controls
  const handleToggleStepComplete = (stepId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    if (!currentRoutine) return;

    const step = currentRoutine.steps.find((s) => s.id === stepId);
    const willBeCompleted = !step?.completed;

    const updatedSteps = currentRoutine.steps.map((s) => {
      if (s.id === stepId) {
        return { ...s, completed: willBeCompleted };
      }
      return s;
    });

    const updated: Routine = {
      ...currentRoutine,
      steps: updatedSteps,
      firstThen: currentRoutine.firstThen
        ? {
            ...currentRoutine.firstThen,
            completedFirst: updatedSteps[0]?.completed ?? false,
            completedThen: updatedSteps[1]?.completed ?? false,
          }
        : undefined,
    };

    updateRoutine(updated);
    playChime(willBeCompleted ? 'star' : 'tap');

    // If step was completed and it was the active timer step, advance timer
    if (
      willBeCompleted &&
      activeRoutineTimer &&
      activeRoutineTimer.routineId === currentRoutine.id &&
      activeRoutineTimer.stepId === stepId
    ) {
      advanceRoutineTimerStep(false);
    }
  };

  const toggleRoutineStep = (stepId: string) => handleToggleStepComplete(stepId);

  const handleStepRowClick = (step: VisualScheduleStep) => {
    if (!currentRoutine) return;
    const stepIdx = currentRoutine.steps.findIndex((s) => s.id === step.id);
    if (stepIdx === -1) return;

    playChime('tap');

    // If timer is already running for this exact step, toggle play/pause
    if (
      activeRoutineTimer &&
      activeRoutineTimer.routineId === currentRoutine.id &&
      activeRoutineTimer.stepId === step.id
    ) {
      toggleRoutineTimerPlayPause();
      return;
    }

    // Otherwise start timer for this step
    startRoutineTimer(currentRoutine, stepIdx);
  };

  const formatTimerSeconds = (s: number): string => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const isStepTimerActive = (stepId: string): boolean => {
    return !!(
      activeRoutineTimer &&
      activeRoutineTimer.routineId === currentRoutine?.id &&
      activeRoutineTimer.stepId === stepId &&
      activeRoutineTimer.isRunning
    );
  };

  const isStepTimerSelected = (stepId: string): boolean => {
    return !!(
      activeRoutineTimer &&
      activeRoutineTimer.routineId === currentRoutine?.id &&
      activeRoutineTimer.stepId === stepId
    );
  };

  const mobileAacTiles = [
    {
      id: 'food',
      label: t('I want food'),
      speechText: t('I want food'),
      symbolUrl: resolveAacImageUrl({ symbolId: 'food', label: 'food', category: 'food' }),
      borderHover: 'hover:border-amber-400',
      bgTone: 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/40',
    },
    {
      id: 'drink',
      label: t('I want a drink'),
      speechText: t('I want a drink'),
      symbolUrl: resolveAacImageUrl({ symbolId: 'drink', label: 'drink', category: 'drinks' }),
      borderHover: 'hover:border-orange-400',
      bgTone: 'bg-orange-50/80 dark:bg-orange-950/40 border-orange-200/80 dark:border-orange-800/40',
    },
    {
      id: 'play',
      label: t('I want to play'),
      speechText: t('I want to play'),
      symbolUrl: resolveAacImageUrl({ symbolId: 'play_,_to', label: 'play', category: 'activities' }),
      borderHover: 'hover:border-rose-400',
      bgTone: 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/40',
    },
    {
      id: 'break',
      label: t('I need a break'),
      speechText: t('I need a break'),
      symbolUrl: resolveAacImageUrl({ symbolId: 'break_,_to', label: 'break', category: 'core' }),
      borderHover: 'hover:border-sky-400',
      bgTone: 'bg-sky-50/80 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/40',
    },
  ];

  const pendingRoutineSteps = currentRoutine?.steps.filter((s) => !s.completed) || [];
  const displayedRoutineSteps = pendingRoutineSteps.length > 0 
    ? pendingRoutineSteps.slice(0, 2) 
    : (currentRoutine?.steps.slice(0, 2) || []);

  const allRoutineStepsCompleted =
    (currentRoutine?.steps.length || 0) > 0 &&
    currentRoutine!.steps.every((s) => s.completed);

  const renderRoutineScheduleCard = (isDesktopWidget = false) => {
    if (!currentRoutine) return null;

    return (
      <div className={`space-y-2 ${isDesktopWidget ? 'w-full' : ''}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-800 dark:text-amber-400">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-sm font-black text-stone-900 dark:text-stone-100 leading-none">
              {t("Today's routine")}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setChildView('my-routine');
              playChime('tap');
            }}
            className="text-xs font-black text-amber-800 dark:text-amber-400 hover:text-amber-900 flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100/70 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 cursor-pointer active:scale-95 transition-all"
          >
            <span>{t('Open schedule')}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className={`bg-white dark:bg-slate-900 border-2 ${navStyles.cardBorder} rounded-3xl p-3 space-y-2 shadow-xs transition-colors duration-300`}>
          {displayedRoutineSteps.length === 0 ? (
            <div className="text-center py-4 text-xs font-bold text-stone-500">
              {t('All routine steps completed for today!')}
            </div>
          ) : (
            displayedRoutineSteps.map((step, idx) => {
              const timerActive = isStepTimerActive(step.id);
              const timerSelected = isStepTimerSelected(step.id);
              const stepIndexInRoutine = currentRoutine.steps.findIndex((s) => s.id === step.id);
              const stepDisplayNumber = stepIndexInRoutine !== -1 ? stepIndexInRoutine + 1 : idx + 1;

              return (
                <div
                  key={step.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleStepRowClick(step)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleStepRowClick(step);
                    }
                  }}
                  title={timerActive ? t('Pause step timer') : t('Start step timer')}
                  className={`flex items-center justify-between p-2 rounded-2xl hover:bg-stone-50 dark:hover:bg-slate-800/50 transition-all cursor-pointer active:scale-[0.99] select-none ${
                    timerActive
                      ? 'bg-amber-50/80 dark:bg-amber-950/40 ring-2 ring-amber-400 dark:ring-amber-500 shadow-xs'
                      : timerSelected
                      ? 'bg-stone-50/80 dark:bg-slate-800/40 ring-1 ring-amber-300 dark:ring-amber-700'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`w-6 h-6 rounded-full font-black text-xs flex items-center justify-center shrink-0 transition-colors ${
                        timerActive
                          ? 'bg-amber-400 text-stone-900 animate-pulse'
                          : 'bg-amber-100 dark:bg-amber-950 text-amber-950 dark:text-amber-200'
                      }`}
                    >
                      {stepDisplayNumber}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 p-1 flex items-center justify-center shrink-0">
                      {step.photoUrl ? (
                        <img src={step.photoUrl} alt={step.title} className="w-full h-full object-contain" />
                      ) : (
                        <RoutineStickerIcon emoji={step.emoji || 'routine'} title={step.title} className="w-full h-full object-contain" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3
                        className={`text-xs font-black truncate text-stone-900 dark:text-stone-100 ${
                          step.completed ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {t(step.title)}
                      </h3>
                      {timerActive && activeRoutineTimer ? (
                        <span className="text-[10px] text-amber-600 dark:text-amber-400 font-black flex items-center gap-1">
                          <Clock className="w-3 h-3 animate-spin" style={{ animationDuration: '4s' }} />
                          <span>{formatTimerSeconds(activeRoutineTimer.secondsLeft)} {t('remaining')}</span>
                        </span>
                      ) : (
                        <p className="text-[10px] text-stone-500 dark:text-stone-400 font-bold">
                          {step.time || `${step.durationMin || 5} min`}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleToggleStepComplete(step.id, e)}
                    aria-label={`Mark ${step.title} complete`}
                    title={step.completed ? t('Mark incomplete') : t('Mark complete')}
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                      step.completed
                        ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
                        : 'border-stone-300 dark:border-stone-600 text-transparent hover:border-emerald-500 hover:text-emerald-500'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>
                </div>
              );
            })
          )}

          {allRoutineStepsCompleted && (
            <div className="flex items-center justify-between pt-1 px-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('All routine steps completed for today!')}</span>
              </span>
              <button
                type="button"
                onClick={() => resetRoutine(currentRoutine.id)}
                className="text-[10px] font-black text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>{t('Reset')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col flex-1 pb-24 max-w-7xl mx-auto w-full px-2 sm:px-4 py-2 select-none">
      
      {/* ============================================================== */}
      {/* MOBILE EXECUTIVE FLOATING HOMEPAGE (< md screens)              */}
      {/* ============================================================== */}
      <div className="block md:hidden w-full max-w-md mx-auto space-y-3.5 pb-28 pt-1">
        {/* 1. FLOATING HEADER ISLAND */}
        <div style={{ boxShadow: navStyles.headerShadow }}
          className={`bg-white/95 dark:bg-slate-900/95 border-2 ${navStyles.headerBorder} rounded-3xl p-2.5 sm:p-3 flex items-center justify-between gap-1.5 transition-all duration-300`}>
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink">
            <button
              type="button"
              onClick={() => {
                setShowAboutMeModal(true);
                playChime('tap');
              }}
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl ${navStyles.activePillBg} border ${navStyles.dockBorder} p-1 flex items-center justify-center shadow-2xs shrink-0 cursor-pointer hover:scale-105 active:scale-95 transition-all`}
              title="About Me"
            >
              {getThemeIcon(currentTheme) ? (
                <img src={getThemeIcon(currentTheme)} alt="Mascot" className="w-full h-full object-contain" />
              ) : (
                <BeeMascotSticker className="w-full h-full object-contain" />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100 leading-tight truncate">
                {childProfile.name?.trim() ? `${t('Hi')}, ${childProfile.name.trim()}!` : t('Welcome!')}
              </h1>
            </div>
          </div>

          {/* Right Action Groups (Link, Help, Sensory & Caregiver Hub) */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Grouped Utility Actions Capsule (Link, Help, Sensory) */}
            <div className="bg-[#FFFDF7] dark:bg-slate-800/90 border border-amber-200/90 dark:border-slate-700 rounded-2xl p-0.5 sm:p-1 flex items-center gap-0.5 shadow-2xs shrink-0">
              {/* Link / Live Status */}
              <button
                type="button"
                onClick={() => {
                  if (!isPremium) {
                    triggerUpgrade('Caregiver Remote Live Sync & Portal is a BeeYou Plus feature! Start your 15-day free trial.');
                    return;
                  }
                  setShowCaregiverModal(true);
                  playChime('tap');
                }}
                className={`px-1.5 sm:px-2 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95 ${
                  isCaregiverConnected
                    ? 'bg-emerald-500 text-white shadow-2xs'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-amber-100/60 dark:hover:bg-slate-700'
                }`}
                title={isCaregiverConnected ? `${t('Live')} (${connectionStatus.peerName || 'Caregiver'})` : t('Caregiver Link')}
                aria-label={t('Caregiver Link')}
              >
                {isCaregiverConnected ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                    <Wifi className="w-3.5 h-3.5 text-white shrink-0" />
                    <span className="hidden sm:inline font-bold">{t('Live')}</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
                    <span className="hidden sm:inline font-bold">{t('Link')}</span>
                  </>
                )}
              </button>

              {/* Help Hub */}
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  window.dispatchEvent(new CustomEvent('beeyou_open_caregiver_help_hub'));
                }}
                className="px-1.5 sm:px-2 py-1 rounded-xl text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-amber-100/60 dark:hover:bg-slate-700 flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                title={t('Help & Quick Guides')}
                aria-label={t('Help')}
              >
                <HelpCircle className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
                <span className="hidden sm:inline font-bold">{t('Help')}</span>
              </button>

              {/* Sensory Preferences */}
              <button
                type="button"
                onClick={() => {
                  setShowAccessibilityModal(true);
                  playChime('tap');
                }}
                className="px-1.5 sm:px-2 py-1 rounded-xl text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-amber-100/60 dark:hover:bg-slate-700 flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                title={t('Sensory & Accessibility Preferences')}
                aria-label={t('Sensory')}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" />
                <span className="hidden sm:inline font-bold">{t('Sensory')}</span>
              </button>
            </div>

            {/* Vertical Separator */}
            <div className="h-5 w-px bg-amber-200/80 dark:bg-slate-700 mx-0.5 shrink-0" />

            {/* Combined Unified Caregiver Hub & PIN Lock Button */}
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                if (userAgeGroup === 'adult' && !settings?.pin) {
                  setActiveDeviceView('caregiver');
                  try {
                    sessionStorage.setItem('beeyou_active_device_view', 'caregiver');
                    localStorage.setItem('beeyou_active_device_view', 'caregiver');
                  } catch {}
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('beeyou_role_change', { detail: { role: 'caregiver' } }));
                  }
                } else {
                  setShowPinModal(true);
                }
              }}
              className="bg-[#E5933A] hover:bg-[#D98229] active:scale-95 text-white font-black text-xs sm:text-sm px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl flex items-center gap-1 sm:gap-1.5 shadow-xs transition-all cursor-pointer shrink-0 border border-amber-500/80"
              title={userAgeGroup === 'adult' ? t('Caregiver Hub & Settings') : t('Caregiver Hub (Protected by PIN)')}
              aria-label={t('Caregiver Hub')}
            >
              <Crown className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{t('Hub')}</span>
              <Lock className="w-3 h-3 text-amber-200/90 ml-0.5" />
            </button>
          </div>
        </div>

        {/* 2. ACTION PILLS ROW */}
        <div className="grid grid-cols-4 gap-2">
          <CaregiverLockShield
            title="Customize Dashboard"
            onUnlocked={() => {
              setShowDashboardCustomizer(true);
            }}
          >
            <button
              type="button"
              className={`w-full ${currentTheme?.palette?.primaryBg || "bg-amber-400 dark:bg-amber-500"} ${currentTheme?.palette?.primaryHover || "hover:bg-amber-500"} text-white font-black text-[11px] py-2.5 px-1 rounded-2xl flex flex-col items-center gap-1 shadow-sm active:translate-y-[2px] active:shadow-none transition-all cursor-pointer`}
            >
              <SlidersHorizontal className="w-4 h-4 opacity-90" />
              <span>{t('Customize')}</span>
            </button>
          </CaregiverLockShield>

          <button
            type="button"
            onClick={() => {
              setShowThemeModal(true);
              playChime('tap');
            }}
            className="bg-white dark:bg-slate-900 border border-[#E8DFC2] dark:border-slate-800 text-stone-700 dark:text-stone-200 font-bold text-[11px] py-2.5 px-1 rounded-2xl flex flex-col items-center gap-1 shadow-[0_2px_0_#E2D7C3] active:translate-y-[2px] active:shadow-none transition-all hover:bg-stone-50 cursor-pointer"
          >
            <Palette className="w-4 h-4 text-purple-600" />
            <span>{t('Theme')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowCaregiverAlertModal(true);
              playChime('tap');
            }}
            className="bg-white dark:bg-slate-900 border border-[#E8DFC2] dark:border-slate-800 text-stone-700 dark:text-stone-200 font-bold text-[11px] py-2.5 px-1 rounded-2xl flex flex-col items-center gap-1 shadow-[0_2px_0_#E2D7C3] active:translate-y-[2px] active:shadow-none transition-all hover:bg-stone-50 cursor-pointer"
          >
            <Heart className="w-4 h-4 text-rose-500" />
            <span>{t('Favorites')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isPremium) {
                triggerUpgrade('Caregiver Remote Live Sync & Portal is a BeeYou Plus feature! Start your 15-day free trial.');
                return;
              }
              setShowCaregiverModal(true);
              playChime('tap');
            }}
            className="bg-white dark:bg-slate-900 border border-[#E8DFC2] dark:border-slate-800 text-stone-700 dark:text-stone-200 font-bold text-[11px] py-2.5 px-1 rounded-2xl flex flex-col items-center gap-1 shadow-[0_2px_0_#E2D7C3] active:translate-y-[2px] active:shadow-none transition-all hover:bg-stone-50 cursor-pointer"
          >
            <LinkIcon className="w-4 h-4 text-sky-600" />
            <span>{t('Link')}</span>
          </button>
        </div>

        {/* PLANS CHANGED BANNER (If Active) */}
        {plansChanged.active && (
          <button
            type="button"
            aria-label={`Plans changed. New Plan: ${t(plansChanged.newPlanTitle)}. Tap to see calm plan.`}
            onClick={() => setShowPlansChangedModal(true)}
            className="w-full text-left bg-amber-100/95 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-700/60 rounded-3xl p-4 flex items-center justify-between shadow-xs active:scale-98 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <PlansChangeStorySticker size={36} className="w-9 h-9 shrink-0 drop-shadow-xs" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white font-black text-[10px] uppercase tracking-wider">
                    {t('Plans Changed')}
                  </span>
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200">{t('Tap to see calm plan')}</span>
                </div>
                <h2 className="text-sm font-black text-amber-950 dark:text-amber-100 mt-0.5">
                  {t('New Plan')}: {t(plansChanged.newPlanTitle)}
                </h2>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0" />
          </button>
        )}

        {/* 3. TAP TO SPEAK (AAC Communication) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-800 dark:text-amber-400">
                <MessageSquare className="w-3.5 h-3.5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-stone-900 dark:text-stone-100 leading-none">{t('Tap to Speak')}</h2>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 font-bold">{t('AAC communication')}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setChildView('aac');
                playChime('tap');
              }}
              className={`text-xs font-black ${navStyles.activeTextColor} flex items-center gap-1 px-2.5 py-1 rounded-full ${navStyles.badgeBg} border ${navStyles.cardBorder} cursor-pointer active:scale-95 transition-all`}
            >
              <span>{t('More words')}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {mobileAacTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => {
                  playChime('tap');
                  const tTap = performance.now();
                  speak(tile.speechText, { force: true, gestureTime: tTap });
                }}
                className={`bg-white dark:bg-slate-900 border-2 border-[#EADFCB] dark:border-slate-800 ${tile.borderHover} p-4 rounded-3xl flex flex-col items-center justify-center text-center gap-2 shadow-xs active:scale-95 transition-all cursor-pointer group`}
              >
                <div className={`w-16 h-16 rounded-2xl ${tile.bgTone} p-2 flex items-center justify-center`}>
                  <img src={tile.symbolUrl} alt={tile.label} className="w-full h-full object-contain" />
                </div>
                <span className="text-xs font-black text-stone-900 dark:text-stone-100 group-hover:text-amber-900 dark:group-hover:text-amber-400">
                  {tile.label}
                </span>
              </button>
            ))}
          </div>
        </div>

                {/* 4. TODAY'S ROUTINE (Next 2 Steps) */}
        {renderRoutineScheduleCard(false)}

        {/* 5. QUICK TOOLS */}
        <div className="space-y-2">
          <div>
            <h2 className="text-sm font-black text-stone-900 dark:text-stone-100 leading-none">{t('Quick tools')}</h2>
            <span className="text-[10px] text-stone-500 dark:text-stone-400 font-bold">{t('Helpful for daily support')}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {/* Spoon Energy */}
            <button
              type="button"
              onClick={() => {
                setShowSpoonModal(true);
                playChime('tap');
              }}
              className={`bg-white dark:bg-slate-900 border-2 ${navStyles.cardBorder} p-2.5 rounded-2xl flex flex-col items-center text-center gap-1 shadow-2xs hover:border-current cursor-pointer active:scale-95 transition-all`}
            >
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 p-1 flex items-center justify-center">
                <SpoonSticker size={24} className="w-6 h-6 object-contain" />
              </div>
              <div className="text-[11px] font-black text-stone-900 dark:text-stone-100 leading-tight">{t('Spoon Energy')}</div>
              <div className="text-[9px] text-stone-500 dark:text-stone-400 font-bold">{t('Track energy')} &rsaquo;</div>
            </button>

            {/* Medication */}
            <button
              type="button"
              onClick={() => {
                setShowMedicationModal(true);
                playChime('tap');
              }}
              className={`bg-white dark:bg-slate-900 border-2 ${navStyles.cardBorder} p-2.5 rounded-2xl flex flex-col items-center text-center gap-1 shadow-2xs hover:border-current cursor-pointer active:scale-95 transition-all`}
            >
              <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 p-1 flex items-center justify-center">
                <MedicationSticker size={24} className="w-6 h-6 object-contain" />
              </div>
              <div className="text-[11px] font-black text-stone-900 dark:text-stone-100 leading-tight">{t('Medication')}</div>
              <div className={`text-[9px] font-black ${navStyles.badgeBg} px-1.5 py-0.2 rounded-full`}>
                {medications?.length || 0} {t('active')} &rsaquo;
              </div>
            </button>

            {/* Visual Timer */}
            <button
              type="button"
              onClick={() => {
                setShowPieTimerModal(true);
                playChime('tap');
              }}
              className={`bg-white dark:bg-slate-900 border-2 ${navStyles.cardBorder} p-2.5 rounded-2xl flex flex-col items-center text-center gap-1 shadow-2xs hover:border-current cursor-pointer active:scale-95 transition-all`}
            >
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 p-1 flex items-center justify-center">
                <CountdownTimerSticker size={24} className="w-6 h-6 object-contain" />
              </div>
              <div className="text-[11px] font-black text-stone-900 dark:text-stone-100 leading-tight">{t('Visual Timer')}</div>
              <div className="text-[9px] text-stone-500 dark:text-stone-400 font-bold">{t('Focus & calm')} &rsaquo;</div>
            </button>
          </div>
        </div>

        {/* 6. SENSORY SOS BUTTON REMOVED IN FAVOR OF FLOATING SENSORY SOS */}
      </div>

      {/* ============================================================== */}
      {/* DESKTOP & TABLET DASHBOARD STUDIO (>= md screens)              */}
      {/* ============================================================== */}
      <div className="hidden md:flex flex-col space-y-4">

      
      {/* ── TOP PROMINENT HEADER & DASHBOARD CONTROL BAR ── */}
      <div className={`${themeStyles.headerBar} rounded-2xl p-3 sm:p-4 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row items-center justify-between gap-3`}>
        {/* Left: Friendly Greeting & Status */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            type="button"
            aria-label="Open About Me ID card"
            onClick={() => {
              setShowAboutMeModal(true);
              playChime('tap');
            }}
            className={`w-12 h-12 rounded-2xl ${themeStyles.headerButton} flex items-center justify-center p-1.5 shadow-2xs cursor-pointer hover:scale-105 active:scale-95 transition-all shrink-0 focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none`}
            title="About Me ID Card"
          >
            <IdCardSticker className="w-full h-full object-contain" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className={`text-base sm:text-lg font-black ${themeStyles.headerText} leading-tight`}>
                {childProfile.name?.trim() ? `${t('Hi')}, ${childProfile.name.trim()}!` : t('Welcome!')}
              </h2>
            </div>
          </div>
        </div>

        {/* Right: PROMINENT EDIT DASHBOARD & QUICK ACTION BUTTONS */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
          {/*  PROMINENT CUSTOMIZE DASHBOARD BUTTON (Admin Clutter Shield Protected) */}
          <CaregiverLockShield
            title="Dashboard Customization"
            onUnlocked={() => {
              setShowDashboardCustomizer(true);
            }}
          >
            <button
              type="button"
              aria-label="Customize and reorder dashboard widgets"
              className={`px-4 py-2.5 min-h-[44px] rounded-xl ${currentTheme?.palette?.badgeBg || 'bg-amber-400'} hover:opacity-90 ${currentTheme?.palette?.textAccent || 'text-amber-950'} border ${currentTheme?.palette?.primaryBorder || 'border-amber-500/80'} font-black text-xs sm:text-sm flex items-center gap-2 shadow-xs active:scale-95 cursor-pointer transition-all shrink-0 focus-visible:ring-4 focus-visible:outline-none`}
              title={userPersona === 'adult' ? t('Customize and reorder dashboard widgets') : t('Customize and reorder dashboard widgets (Protected)')}
            >
              <SlidersHorizontal className="w-4 h-4 opacity-80" aria-hidden="true" />
              <span>{t('Customize Dashboard')}</span>
            </button>
          </CaregiverLockShield>

          {/* Morning Brief (if enabled) */}
          {enabledFeatures?.morningBrief !== false && (
            <button
              type="button"
              aria-label="Open Morning Brief"
              onClick={() => {
                setShowMorningBrief(true);
                playChime('tap');
              }}
              className={`p-2.5 min-w-[44px] min-h-[44px] rounded-xl ${themeStyles.headerButton} shadow-xs active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none`}
              title="Open Morning Brief"
            >
              <OutdoorSunSticker size={20} className="w-5 h-5 drop-shadow-2xs" />
            </button>
          )}

          {/* Themes & Visual Customizer */}
          <button
            type="button"
            aria-label="Open Themes & Visual Style"
            onClick={() => {
              setShowThemeModal(true);
              playChime('tap');
            }}
            className={`p-2.5 min-w-[44px] min-h-[44px] rounded-xl ${themeStyles.headerButton} shadow-xs active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none`}
            title="Themes & Visual Customizer"
          >
            <Palette className={`w-4 h-4 ${isTurtleTheme ? 'text-emerald-700' : isFrogTheme ? 'text-lime-700' : isDinoTheme ? 'text-amber-800' : (currentTheme?.palette?.textAccent || 'text-amber-600')}`} aria-hidden="true" />
          </button>

          {/* Caregiver Alert / Connect */}
          <button
            type="button"
            aria-label="Caregiver Pairing and Connect"
            onClick={() => {
              if (!isPremium) {
                triggerUpgrade('Caregiver Remote Live Sync & Portal is a BeeYou Plus feature! Start your 15-day free trial.');
                return;
              }
              setShowCaregiverModal(true);
              playChime('tap');
            }}
            className={`p-2.5 min-w-[44px] min-h-[44px] rounded-xl ${themeStyles.headerButton} shadow-xs active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 focus-visible:ring-4 focus-visible:outline-none`}
            title="Caregiver Pairing & Connect"
          >
            <Heart className="w-4 h-4 text-rose-500" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 1. PLANS CHANGED BANNER (If Active) */}
      {plansChanged.active && (
        <button
          type="button"
          aria-label={`Plans changed. New Plan: ${t(plansChanged.newPlanTitle)}. Tap to see calm plan.`}
          onClick={() => setShowPlansChangedModal(true)}
          className={`w-full text-left ${isTurtleTheme ? 'bg-emerald-100/90 border-emerald-400' : isFrogTheme ? 'bg-lime-100/90 border-lime-400' : (currentTheme?.palette?.primaryLight || 'bg-amber-100/95')} border-2 rounded-3xl p-4 sm:p-5 flex items-center justify-between shadow-md cursor-pointer transition-all active:scale-98 animate-in fade-in focus-visible:ring-4 focus-visible:outline-none`}
        >
          <div className="flex items-center gap-3">
            {isDinoTheme ? (
              <DinoRexSticker size={42} className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 drop-shadow-sm" />
            ) : isTurtleTheme ? (
              <TurtleArchedBridgeSticker size={42} className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 drop-shadow-sm" />
            ) : (
              <PlansChangeStorySticker size={42} className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 drop-shadow-sm" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full ${isTurtleTheme ? 'bg-emerald-700' : isFrogTheme ? 'bg-lime-700' : (currentTheme?.palette?.primaryBg || 'bg-amber-500')} text-white font-black text-[10px] uppercase tracking-wider`}>
                  {t('Plans Changed')}
                </span>
                <span className={`text-xs font-bold ${isTurtleTheme ? 'text-emerald-800' : isFrogTheme ? 'text-lime-800' : (currentTheme?.palette?.textAccent ? 'opacity-80' : 'text-amber-900')}`}>{t('Tap to see calm plan')}</span>
              </div>
              <h2 className={`text-base sm:text-lg font-black ${isTurtleTheme ? 'text-emerald-950' : isFrogTheme ? 'text-lime-950' : (currentTheme?.palette?.textAccent || 'text-amber-950')} mt-0.5`}>
                {t('New Plan')}: {t(plansChanged.newPlanTitle)}
              </h2>
            </div>
          </div>
          <ArrowRight className={`w-6 h-6 ${isTurtleTheme ? 'text-emerald-700' : isFrogTheme ? 'text-lime-700' : (currentTheme?.palette?.textAccent || 'text-amber-700')} shrink-0`} aria-hidden="true" />
        </button>
      )}

      {/* 2. MAIN WORKSPACE: 2-Column with Silicone AAC Tray OR Full-Width Bento Grid */}
      {(() => {
        const isAacFeatureEnabled = enabledFeatures?.aacCommunication !== false && enabledFeatures?.aac !== false;
        const isAacActive = isAacFeatureEnabled && isWidgetEnabled('quick_aac');

        const renderWidgetCard = (widget: (typeof enabledWidgets)[0], isFullWidth = false) => {
          switch (widget.id) {
            case 'mascot_companion': {
              const displayName = childProfile.name?.trim() ? childProfile.name.trim() : null;
              return (
                <div 
                  key={widget.id}
                  className={`${themeStyles.mascotBanner} flex items-center justify-between gap-3 transition-all ${
                    isFullWidth ? 'col-span-1' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button 
                      type="button"
                      onClick={() => {
                        setShowMascotIconPicker(true);
                        playChime('tap');
                      }}
                      className={`${themeStyles.mascotBadge} cursor-pointer hover:scale-105 active:scale-95 transition-all p-1`}
                      title={t("Change mascot companion icon from Icon Library")}
                      aria-label={t("Change mascot companion icon from Icon Library")}
                    >
                      {getThemeIcon(currentTheme) ? (
                        <img
                          src={getThemeIcon(currentTheme)}
                          alt={currentTheme?.mascotName || 'Mascot'}
                          className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-2xs select-none pointer-events-none"
                        />
                      ) : (
                        <RoutineStickerIcon
                          emoji={currentTheme?.mascotEmoji || ''}
                          title={currentTheme?.mascotName || 'Bee Mascot'}
                          className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-2xs"
                        />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className={`text-xl sm:text-2xl font-black ${themeStyles.headerText} tracking-tight leading-none truncate`}>
                          {displayName ? `${t('Hi')}, ${displayName}!` : `${t('Welcome to BeeYou')}!`}
                        </h2>
                        {isTurtleTheme && (
                          <TurtleWelcomeSignSticker size={28} className="w-7 h-7 shrink-0 object-contain drop-shadow-2xs" />
                        )}
                        {isDinoTheme && (
                          <DinoRexSticker size={28} className="w-7 h-7 shrink-0 object-contain drop-shadow-2xs" />
                        )}
                      </div>
                      <p className={`text-xs ${themeStyles.headerSubtext} font-semibold mt-1 truncate`}>
                        {currentTheme?.greetingMessage ? t(currentTheme.greetingMessage) : t("Let's have a calm, wonderful day!")}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Edit and customize dashboard layout"
                    onClick={() => {
                      setShowDashboardCustomizer(true);
                      playChime('tap');
                    }}
                    className={themeStyles.mascotButton}
                    title="Edit & customize dashboard layout"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                </div>
              );
            }

            case 'quick_aac':
              if (!isAacFeatureEnabled) return null;
              return !isAacActive ? (
                <div key={widget.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 col-span-1">
                  <button
                    onClick={() => {
                      setChildView('aac');
                      playChime('tap');
                    }}
                    className={themeStyles.quickAacTalk}
                  >
                    <QuickPhrasesSticker size={24} className="w-6 h-6 shrink-0 drop-shadow-xs" />
                    <span>{t('Talk')}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowCopingToolkit(true);
                      playChime('tap');
                    }}
                    className={themeStyles.quickAacCalm}
                  >
                    <FavQuietBreakSticker size={24} className="w-6 h-6 shrink-0 drop-shadow-xs" />
                    <span>{t('Calm down')}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowCaregiverAlertModal(true);
                      playChime('tap');
                    }}
                    className={themeStyles.quickAacHelp}
                  >
                    <FavHelpSosSticker size={24} className="w-6 h-6 shrink-0 drop-shadow-xs" />
                    <span>{t('I need help')}</span>
                  </button>
                </div>
              ) : null;

            case 'routine_schedule':
              return currentRoutine ? (
                <div 
                  key={widget.id} 
                  className={isFullWidth ? 'md:col-span-2' : ''}
                >
                  {renderRoutineScheduleCard(true)}
                </div>
              ) : null;

            case 'pie_timer':
              return (
                <button
                  key={widget.id}
                  onClick={() => {
                    setShowPieTimerModal(true);
                    playChime('tap');
                  }}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t('Visual Pie Clock')}
                    </div>
                    <div className={`text-xs ${themeStyles.headerSubtext} font-medium leading-snug mt-0.5 truncate`}>
                      {t('Time Timer analog visual countdown disk')}
                    </div>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                    <CountdownTimerSticker className="w-full h-full object-contain" />
                  </div>
                </button>
              );

            case 'five_point_scale':
              return (
                <button
                  key={widget.id}
                  onClick={() => {
                    setShowFivePointModal(true);
                    playChime('tap');
                  }}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t('5-Point Emotional Scale')}
                    </div>
                    <div className={`text-xs ${themeStyles.headerSubtext} font-medium leading-snug mt-0.5 truncate`}>
                      {t('Thermometer & calming regulation tools')}
                    </div>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                    <ThermometerSticker className="w-full h-full object-contain" />
                  </div>
                </button>
              );

            case 'fidget_toys':
              return (
                <button
                  key={widget.id}
                  onClick={() => {
                    setShowFidgetModal(true);
                    playChime('tap');
                  }}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t('Fidget Corner & Stimming')}
                    </div>
                    <div className={`text-xs ${themeStyles.headerSubtext} font-medium leading-snug mt-0.5 truncate`}>
                      {t('Bubble pop, sand ripple & marble')}
                    </div>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                    <FidgetBubblesSticker className="w-full h-full object-contain" />
                  </div>
                </button>
              );

            case 'decision_wheel':
              return (
                <button
                  key={widget.id}
                  onClick={() => {
                    setShowDecisionWheelModal(true);
                    playChime('tap');
                  }}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t('Decision Wheel')}
                    </div>
                    <div className={`text-xs ${themeStyles.headerSubtext} font-medium leading-snug mt-0.5 truncate`}>
                      {t('Spin to break choice paralysis')}
                    </div>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                    <DecisionWheelSticker className="w-full h-full object-contain" />
                  </div>
                </button>
              );

            case 'medication_tracker':
              return (
                <button
                  key={widget.id}
                  onClick={() => {
                    setShowMedicationModal(true);
                    playChime('tap');
                  }}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t('Medication Reminders')}
                    </div>
                    <div className={`text-xs ${themeStyles.headerSubtext} font-medium leading-snug mt-0.5 truncate`}>
                      {medications.length} {t('active prescriptions')}
                    </div>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                    <MedicationSticker className="w-full h-full object-contain" />
                  </div>
                </button>
              );

            case 'spoon_budget':
              return (
                <button
                  key={widget.id}
                  onClick={() => {
                    setShowSpoonModal(true);
                    playChime('tap');
                  }}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t('Spoon Energy Budget')}
                    </div>
                    <div className={`text-xs ${themeStyles.headerSubtext} font-medium leading-snug mt-0.5 truncate`}>
                      {todaySpoonEntry ? `${todaySpoonEntry.totalSpoons - todaySpoonEntry.usedSpoons} ${t('spoons left today')}` : t('Track energy & prevent burnout')}
                    </div>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                    <SpoonSticker className="w-full h-full object-contain" />
                  </div>
                </button>
              );

            case 'mood_journal':
              return (
                <button
                  key={widget.id}
                  onClick={() => {
                    setShowMoodJournalModal(true);
                    playChime('tap');
                  }}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t('Mood Journal & Triggers')}
                    </div>
                    <div className={`text-xs ${themeStyles.headerSubtext} font-medium leading-snug mt-0.5 truncate`}>
                      {moodJournalEntries.length} {t('reflections recorded')}
                    </div>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                    {isTurtleTheme ? (
                      <TurtleSeedlingSticker className="w-full h-full object-contain" />
                    ) : (
                      <MoodJournalSticker className="w-full h-full object-contain" />
                    )}
                  </div>
                </button>
              );

            case 'communication_passport':
              return (
                <button
                  key={widget.id}
                  onClick={() => {
                    setShowPassportModal(true);
                    playChime('tap');
                  }}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t('Communication Passport')}
                    </div>
                    <div className={`text-xs ${themeStyles.headerSubtext} font-medium leading-snug mt-0.5 truncate`}>
                      {t('1-page summary for teachers & dentists')}
                    </div>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 p-0.5 group-hover:scale-110 transition-transform">
                    <IdCardSticker className="w-full h-full object-contain" />
                  </div>
                </button>
              );

            case 'adventure_spotlight':
              return todaysAdventure ? (
                <button
                  type="button"
                  key={widget.id}
                  aria-label={`Life adventure prep: ${t(todaysAdventure.title)}`}
                  onClick={() => setChildView('adventures')}
                  className={themeStyles.card}
                >
                  <div className="min-w-0 flex-1">
                    <span className={themeStyles.adventureTag}>
                      {t('Life Adventure Prep')}
                    </span>
                    <h4 className="font-bold text-sm sm:text-base leading-snug truncate">
                      {t(todaysAdventure.title)}
                    </h4>
                    <p className={`text-xs ${themeStyles.headerSubtext} font-medium truncate mt-0.5`}>
                      {t('Walkthrough, sensory guide & confidence tips.')}
                    </p>
                  </div>
                  <div className="w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform p-1">
                    <RoutineStickerIcon
                      emoji={todaysAdventure.stickerSrc || todaysAdventure.emoji}
                      title={todaysAdventure.title}
                      className="w-full h-full object-contain drop-shadow-2xs"
                    />
                  </div>
                </button>
              ) : null;

            default:
              return null;
          }
        };

        if (isAacActive) {
          // ── 2-COLUMN VIEW WITH TACTILE AAC BOARD ──
          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
              {/* Left Column (60% on Desktop/Tablet): Tactile Silicone AAC Board */}
              <div className="lg:col-span-7 flex flex-col space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                    <span className="text-xs font-black uppercase tracking-wider text-amber-900/80">
                      {t('AAC Sensory Board • Tap to Speak')}
                    </span>
                  </div>
                  <button
                    onClick={() => setChildView('aac')}
                    className={`text-xs font-black flex items-center gap-1 cursor-pointer px-3 py-1 rounded-xl transition-all ${themeStyles.headerButton}`}
                  >
                    <span>{t('Full Vocabulary Board')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Recessed Silicone Tray Base */}
                <div className="p-3 sm:p-5 rounded-[32px] bg-[#EFE9DF] border border-[#E0D8CB] shadow-[inset_0_3px_8px_rgba(0,0,0,0.06),0_2px_12px_rgba(0,0,0,0.02)]">
                  <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    {TACTILE_AAC_TILES.map((tile) => (
                      <div 
                        key={tile.id}
                        className="aspect-square rounded-[24px] bg-[#E4DDD0] p-1 shadow-[inset_0_2px_5px_rgba(0,0,0,0.12)] flex items-center justify-center"
                      >
                        <AccessibleTile
                          variant="aac"
                          label={t(tile.label)}
                          speechText={t(tile.speechText || tile.label)}
                          category={getGrammaticalCategoryLabel(tile.colorType)}
                          onClick={() => handleTactileTileClick(tile)}
                          className="w-full h-full rounded-[22px] bg-[#FCF9F2] hover:bg-white text-stone-900 flex flex-col items-center justify-between p-2 sm:p-2.5 transition-all cursor-pointer shadow-[0_5px_12px_rgba(0,0,0,0.06),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)] active:shadow-[inset_0_2px_6px_rgba(0,0,0,0.18)] active:scale-95 border border-[#EBE3D5] group overflow-hidden"
                          title={t(tile.speechText || tile.label)}
                        >
                          <div className="flex-1 min-h-0 w-full flex items-center justify-center p-0.5 group-hover:scale-105 transition-transform relative pointer-events-none">
                            <img
                              src={resolveAacImageUrl(tile)}
                              alt=""
                              aria-hidden="true"
                              className="w-full h-full object-contain max-h-11 sm:max-h-16 pointer-events-none drop-shadow-2xs"
                              loading="lazy"
                              onError={(e) => {
                                const target = e.currentTarget as HTMLElement;
                                target.style.display = 'none';
                                if (target.nextElementSibling) {
                                  (target.nextElementSibling as HTMLElement).style.display = 'flex';
                                }
                              }}
                            />
                            <span aria-hidden="true" className="hidden text-2xl sm:text-3xl items-center justify-center select-none pointer-events-none">
                              {tile.emoji}
                            </span>
                          </div>
                          <span className="font-black text-[11px] sm:text-xs md:text-sm text-stone-900 tracking-tight text-center leading-tight line-clamp-2 px-0.5 shrink-0 mt-0.5">
                            {t(tile.label)}
                          </span>
                        </AccessibleTile>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Speak Feedback Strip */}
                <div className={themeStyles.feedbackStrip}>
                  <div className="flex items-center gap-2 min-w-0">
                    {lastSpokenPhrase ? (
                      <span className="font-extrabold flex items-center gap-1.5 truncate">
                        <span className="opacity-70 font-semibold">{t('Spoke')}:</span> &ldquo;{lastSpokenPhrase}&rdquo;
                      </span>
                    ) : (
                      <span>{t('Instant Voice Output is active. Tap any tile above to speak aloud.')}</span>
                    )}
                  </div>
                  {lastSpokenPhrase && (
                    <button
                      type="button"
                      onClick={() => {
                        playChime('tap');
                        speak(lastSpokenPhrase, { force: true });
                      }}
                      className={`text-[11px] font-black px-2.5 py-1 rounded-xl transition-all cursor-pointer shrink-0 ml-2 ${themeStyles.headerButton}`}
                      title={t('Repeat phrase')}
                    >
                      <RotateCcw className="w-3 h-3 stroke-[2.5]" /> <span>{t('Repeat')}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column (40% on Desktop/Tablet): Dynamic Customizable Bento Column */}
              <div className="lg:col-span-5 flex flex-col space-y-3.5">
                {enabledWidgets.filter((w) => w.id !== 'quick_aac').map((w) => renderWidgetCard(w, false))}

                <CaregiverLockShield
                  title="Dashboard Customization"
                  onUnlocked={() => setShowDashboardCustomizer(true)}
                  className="w-full"
                >
                  <button
                    type="button"
                    className={`w-full py-3 px-4 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] shadow-2xs mt-1 ${themeStyles.dashedButton}`}
                  >
                    <SlidersHorizontal className={themeStyles.dashedIcon} />
                    <span>＋ {t('Customize / Reorder Dashboard Widgets')}</span>
                  </button>
                </CaregiverLockShield>
              </div>
            </div>
          );
        }

        // ── FULL-WIDTH BENTO GRID (AAC Disabled / Removed) ──
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 items-start">
              {enabledWidgets.map((w) => renderWidgetCard(w, true))}
            </div>

            <CaregiverLockShield
              title="Dashboard Customization"
              onUnlocked={() => setShowDashboardCustomizer(true)}
              className="w-full"
            >
              <button
                type="button"
                className={`w-full py-3.5 px-4 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] shadow-2xs ${themeStyles.dashedButton}`}
              >
                <SlidersHorizontal className={themeStyles.dashedIcon} />
                <span>＋ {t('Customize / Reorder Dashboard Widgets')}</span>
              </button>
            </CaregiverLockShield>
          </div>
        );
      })()}
      </div>

      {showMascotIconPicker && (
        <React.Suspense fallback={null}>
          <IconLibraryModal
            isOpen={showMascotIconPicker}
            onClose={() => setShowMascotIconPicker(false)}
            selectedEmoji={currentTheme?.mascotEmoji || ''}
            title={t("Choose Companion Mascot Icon")}
            onSelectIcon={(emoji, label) => {
              if (currentTheme?.id) {
                updateTheme(currentTheme.id, {
                  mascotEmoji: emoji,
                  mascotName: label,
                });
              }
              setShowMascotIconPicker(false);
              playChime('star');
            }}
          />
        </React.Suspense>
      )}
    </div>
  );
};
