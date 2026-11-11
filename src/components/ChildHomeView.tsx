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
  Lock,
  Crown,
  Wifi,
  WifiOff,
  Bell,
  Utensils,
  LayoutGrid,
  Smartphone,
  Plus,
} from 'lucide-react';
import { 
  playChime,
  getLocalCacheOnly,
  getTtsCacheKey,
  getTtsStreamUrl,
  speakText,
} from '../utils/audio';
import { prewarmPhrases, prewarmCoreAudioVocabulary } from '../utils/audio/speech';
import { getDefaultVoicePersonaForLanguage } from '../data/voicePersonasData';
import { setActiveDeviceView } from '../services/authService';
import { sendCaregiverAlert, sendCaregiverMessage, getPairingCode } from '../services/caregiverSync';
import { triggerHaptic } from '../services/haptics';
import { resolveAacImageUrl } from '../services/symbolService';
import { DashboardWidgetId, AACItem, VisualScheduleStep, Routine } from '../types';
import { isWidgetAvailable } from '../data/navigation';
import { DEFAULT_SPOTLIGHT_ADVENTURE } from '../data/defaultData';
import { getStepSpoonCost } from '../utils/spoonHelper';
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
  ScheduleCalendarSticker,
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
import { SoundscapeWidget } from './soundscapes/SoundscapeWidget';
import { FirstThenBoard } from './FirstThenBoard';
import { TabWidgetGuideModal } from './common/TabWidgetGuideModal';
import { CaregiverChatWidget } from './CaregiverChatWidget';

const IconLibraryModal = React.lazy(() => import('./common/IconLibraryModal').then((m) => ({ default: m.IconLibraryModal })));

export interface ChildHomeViewProps {
  previewTheme?: AppTheme;
}

export const ChildHomeView: React.FC<ChildHomeViewProps> = ({ previewTheme }) => {
  const [showMascotIconPicker, setShowMascotIconPicker] = useState(false);
  const [sentCaregiverNotice, setSentCaregiverNotice] = useState<string | null>(null);
  const [showTabGuide, setShowTabGuide] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      const globalSeen = localStorage.getItem('beeyou_guide_seen_home');
      if (globalSeen === 'true') return false;
      const profileId = localStorage.getItem('beeyou_active_profile_id') || 'default';
      const profileSeen = localStorage.getItem(`beeyou_guide_seen_home_${profileId}`);
      if (profileSeen === 'true') return false;
      if (localStorage.getItem('beeyou_onboarding_completed') !== 'true') return false;
      return true;
    } catch {}
    return false;
  });
  const {
    settings,
    childProfile,
    setChildView,
    plansChanged,
    setShowPlansChangedModal,
    showMorningBrief,
    setShowMorningBrief,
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
    setShowWidgetStudioModal,
    showOnboardingModal,
    updateRoutine,
    toggleRoutineStep: toggleAppRoutineStep,
    adaptiveSpoonDepletion,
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
    addRoutine,
    addAdventure,
    setActiveAdventureId,
    currentLanguage,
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
  const todaysAdventure = (adventures && adventures.length > 0) ? adventures[0] : DEFAULT_SPOTLIGHT_ADVENTURE;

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

  useEffect(() => {
    const isAacActive = enabledFeatures?.aacCommunication !== false && enabledFeatures?.aac !== false;
    if (!isAacActive) return;

    // Silently pre-warm the 9 core tactile homepage phrases on idle priority so clicks are 0ms instant
    const rawPersona = settings?.voicePersona || 'system';
    const personaToUse = rawPersona === 'system'
      ? (getDefaultVoicePersonaForLanguage(settings?.language || 'en') || 'system')
      : rawPersona;
    const lang = settings?.language || 'en';
    const phrases = TACTILE_AAC_TILES.map((tile) => t(tile.speechText || tile.label));

    // Eagerly populate RAM memory cache from local CacheStorage for 0ms instant taps
    phrases.forEach((phrase) => {
      const cacheKey = getTtsCacheKey(personaToUse, lang, phrase);
      const streamUrl = getTtsStreamUrl(personaToUse, lang, phrase);
      getLocalCacheOnly(streamUrl, cacheKey).catch(() => {});
    });

    prewarmPhrases(phrases, personaToUse, lang);
    void prewarmCoreAudioVocabulary(personaToUse, lang);
  }, [settings?.voicePersona, settings?.language, enabledFeatures?.aacCommunication, enabledFeatures?.aac]);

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

  const enabledWidgets = dashboardWidgets.filter((w) => w.enabled);

  // Routine Schedule Handlers & Step Timer Controls
  const handleToggleStepComplete = (stepId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    if (!currentRoutine) return;

    const step = currentRoutine.steps.find((s) => s.id === stepId);
    const willBeCompleted = !step?.completed;

    // Use central toggleAppRoutineStep so adaptive spoon depletion & callbacks fire consistently
    toggleAppRoutineStep(currentRoutine.id, stepId);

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

  const [homeRoutineMode, setHomeRoutineMode] = useState<'first-then' | 'list'>(() => {
    try {
      return (localStorage.getItem('beeyou_home_routine_mode') as 'first-then' | 'list') || 'first-then';
    } catch {
      return 'first-then';
    }
  });

  const toggleHomeRoutineMode = (mode: 'first-then' | 'list') => {
    setHomeRoutineMode(mode);
    try {
      localStorage.setItem('beeyou_home_routine_mode', mode);
    } catch {}
    playChime('tap');
  };

  const pendingRoutineSteps = currentRoutine?.steps.filter((s) => !s.completed) || [];
  const displayedRoutineSteps = pendingRoutineSteps.length > 0 
    ? pendingRoutineSteps.slice(0, 2) 
    : (currentRoutine?.steps.slice(0, 2) || []);

  const allRoutineStepsCompleted =
    (currentRoutine?.steps.length || 0) > 0 &&
    currentRoutine!.steps.every((s) => s.completed);

  const handleCreateStarterRoutine = () => {
    playChime('complete');
    if (addRoutine) {
      addRoutine({
        title: 'Morning Routine',
        category: 'morning',
        emoji: '🌅',
        time: '7:00 AM – 8:30 AM',
        assignedDays: [0, 1, 2, 3, 4, 5, 6],
        firstThen: {
          first: 'Brush Teeth',
          firstEmoji: 'toothbrush',
          then: 'Play Time',
          thenEmoji: 'bubbles',
          completedFirst: false,
          completedThen: false,
        },
        steps: [
          {
            id: `step-${Date.now()}-1`,
            title: 'Brush Teeth',
            instruction: 'Brush teeth for 2 minutes with gentle circles.',
            durationMin: 2,
            completed: false,
            emoji: 'toothbrush',
          },
          {
            id: `step-${Date.now()}-2`,
            title: 'Wash Face & Hands',
            instruction: 'Warm water and soft towel.',
            durationMin: 2,
            completed: false,
            emoji: 'wash_hands',
          },
          {
            id: `step-${Date.now()}-3`,
            title: 'Get Dressed',
            instruction: 'Put on comfortable clothes and socks.',
            durationMin: 5,
            completed: false,
            emoji: 'sneakers',
          },
          {
            id: `step-${Date.now()}-4`,
            title: 'Eat Breakfast',
            instruction: 'Fuel up with your favorite morning food.',
            durationMin: 15,
            completed: false,
            emoji: 'toast',
          },
        ],
      });
    }
  };

  const renderRoutineScheduleCard = (isDesktopWidget = false) => {
    if (!currentRoutine) {
      return (
        <div className={`space-y-2 ${isDesktopWidget ? 'w-full' : ''}`}>
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-800 dark:text-amber-400 shrink-0">
                <Calendar className="w-3.5 h-3.5" />
              </div>
              <h2 className="text-sm font-black text-stone-900 dark:text-stone-100 leading-none truncate">
                {t("Visual Schedule & Routine")}
              </h2>
            </div>
          </div>

          <div className={`bg-white dark:bg-slate-900 border-2 ${navStyles.cardBorder} rounded-3xl p-4 sm:p-6 shadow-xs text-center flex flex-col items-center justify-center gap-3 transition-colors duration-300`}>
            <div className="w-14 h-14 rounded-2xl bg-amber-100/70 dark:bg-amber-950/60 border border-amber-200/90 dark:border-amber-800/60 flex items-center justify-center p-2.5">
              <ScheduleCalendarSticker size={40} className="w-10 h-10 object-contain drop-shadow-xs" />
            </div>

            <div className="max-w-md">
              <h3 className="text-base font-black text-stone-900 dark:text-white">
                {t("Ready for Your Routine")}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 font-medium mt-1 leading-relaxed">
                {t("Step-by-step routine progress, timers, and sticker unlocks. Start with a quick morning starter or create your own.")}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-center mt-1">
              <button
                type="button"
                onClick={handleCreateStarterRoutine}
                className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-3" />
                <span>{t("Add Starter Routine")}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setChildView('my-routine');
                  playChime('tap');
                }}
                className="px-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-800 dark:text-stone-200 font-black text-xs sm:text-sm flex items-center gap-1.5 border border-stone-200 dark:border-slate-700 active:scale-95 transition cursor-pointer"
              >
                <span>{t("Open Schedule Studio")}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={`space-y-2 ${isDesktopWidget ? 'w-full' : ''}`}>
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-800 dark:text-amber-400 shrink-0">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-sm font-black text-stone-900 dark:text-stone-100 leading-none truncate">
              {t("Today's routine")}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* First-Then vs List Mode Switch */}
            <div className="bg-stone-100 dark:bg-slate-800 p-0.5 rounded-xl border border-stone-200 dark:border-slate-700 flex items-center shadow-2xs">
              <button
                type="button"
                onClick={() => toggleHomeRoutineMode('first-then')}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                  homeRoutineMode === 'first-then'
                    ? 'bg-amber-400 text-amber-950 shadow-xs'
                    : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                }`}
                title={t('Focus on 2 steps at a time')}
              >
                {t('First-Then')}
              </button>
              <button
                type="button"
                onClick={() => toggleHomeRoutineMode('list')}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                  homeRoutineMode === 'list'
                    ? 'bg-amber-400 text-amber-950 shadow-xs'
                    : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                }`}
                title={t('Show all upcoming routine steps')}
              >
                {t('List')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setChildView('my-routine');
                playChime('tap');
              }}
              className="text-xs font-black text-amber-800 dark:text-amber-400 hover:text-amber-900 flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full bg-amber-100/70 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 cursor-pointer active:scale-95 transition-all shrink-0"
              title={t('Open full schedule')}
              aria-label={t('Open full schedule')}
            >
              <span className="hidden sm:inline">{t('Schedule')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {homeRoutineMode === 'first-then' ? (
          <div className={`bg-white dark:bg-slate-900 border-2 ${navStyles.cardBorder} rounded-3xl p-3 shadow-xs transition-colors duration-300`}>
            <FirstThenBoard
              routine={currentRoutine}
              onToggleStep={(stepId) => handleToggleStepComplete(stepId)}
            />
          </div>
        ) : (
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
                        <div className="flex items-center gap-1.5">
                          <h3
                            className={`text-xs font-black leading-snug break-words text-stone-900 dark:text-stone-100 ${
                              step.completed ? 'line-through opacity-60' : ''
                            }`}
                          >
                            {t(step.title)}
                          </h3>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakText(t(step.title));
                            }}
                            title={t('Read aloud')}
                            aria-label={`${t('Read aloud')}: ${t(step.title)}`}
                            className="w-5 h-5 rounded-full hover:bg-amber-100 dark:hover:bg-amber-950/50 flex items-center justify-center text-stone-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer shrink-0"
                          >
                            <Volume2 className="w-3 h-3" />
                          </button>
                        </div>
                        {timerActive && activeRoutineTimer ? (
                          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-black flex items-center gap-1">
                            <Clock className="w-3 h-3 animate-spin" style={{ animationDuration: '4s' }} />
                            <span>{formatTimerSeconds(activeRoutineTimer.secondsLeft)} {t('remaining')}</span>
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <p className="text-[10px] text-stone-500 dark:text-stone-400 font-bold">
                              {step.time || `${step.durationMin || 5} min`}
                            </p>
                            {step.completed && step.skippedForRest && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black text-teal-700 dark:text-teal-300 bg-teal-100 dark:bg-teal-950/80 px-1.5 py-0.5 rounded-full border border-teal-300 dark:border-teal-800">
                                <Moon className="w-2.5 h-2.5 text-teal-600 dark:text-teal-400" />
                                <span>{t('Rested')}</span>
                              </span>
                            )}
                            {!step.completed && adaptiveSpoonDepletion && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-bold text-stone-500 dark:text-stone-400 bg-stone-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-stone-200 dark:border-slate-700">
                                <Utensils className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                                <span>{getStepSpoonCost(step)}</span>
                              </span>
                            )}
                          </div>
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
        )}
      </div>
    );
  };

  const isAacFeatureEnabled = enabledFeatures?.aacCommunication !== false && enabledFeatures?.aac !== false;
  const isAacActive = isAacFeatureEnabled && isWidgetEnabled('quick_aac');

  const renderEmptyDashboardCard = () => {
    return (
      <div className="w-full bg-white/90 dark:bg-slate-900/90 border-2 border-dashed border-[#E0D8CB] dark:border-slate-800 rounded-3xl p-6 sm:p-10 text-center flex flex-col items-center justify-center shadow-xs transition-all my-2">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#FCF9F2] dark:bg-slate-800/80 border-2 border-[#EFE9DF] dark:border-slate-700 p-3 sm:p-4 flex items-center justify-center mb-4 shadow-inner">
          <BeeMascotSticker size={72} className="w-full h-full object-contain drop-shadow-sm select-none" />
        </div>
        <h3 className="text-lg sm:text-xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
          {t('What do you want on your home dashboard?')}
        </h3>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 font-medium max-w-md mt-1.5 leading-relaxed">
          {t('Your home dashboard is currently empty. Choose which tools and widgets you want to see, or turn them on and off anytime.')}
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-md">
          <button
            type="button"
            onClick={() => {
              setShowDashboardCustomizer(true);
              playChime('tap');
            }}
            className="w-full sm:w-auto py-3.5 px-6 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-sm sm:text-base shadow-[0_4px_14px_rgba(245,184,101,0.35),inset_0_1.5px_0.5px_rgba(255,255,255,0.8)] transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
          >
            <SlidersHorizontal className="w-4 h-4 stroke-[2.5]" />
            <span>{t('Choose Tools & Widgets')}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderDailyWelcomeGreeting = (isMobile = false) => {
    const displayName = childProfile.name?.trim() ? childProfile.name.trim() : null;
    return (
      <div 
        key="daily_welcome_greeting"
        className={`${themeStyles.mascotBanner} flex items-center justify-between gap-3 transition-all w-full`}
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
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className={`text-xl sm:text-2xl font-black ${themeStyles.headerText} tracking-tight leading-none`}>
                {displayName ? `${t('Hi')}, ${displayName}!` : `${t('Welcome to BeeYou')}!`}
              </h2>
              {isTurtleTheme && (
                <TurtleWelcomeSignSticker size={28} className="w-7 h-7 shrink-0 object-contain drop-shadow-2xs" />
              )}
              {isDinoTheme && (
                <DinoRexSticker size={28} className="w-7 h-7 shrink-0 object-contain drop-shadow-2xs" />
              )}
            </div>
            <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-1 truncate`}>
              {t('Have a wonderful, calm day!')}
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
  };

  const renderWidgetCard = (widget: (typeof enabledWidgets)[0], isFullWidth = false) => {
    switch (widget.id) {
      case 'mascot_companion': {
        return renderDailyWelcomeGreeting(isFullWidth);
      }

      case 'quick_aac':
        if (!isAacFeatureEnabled) return null;
        if (isAacActive) {
          return (
            <div className="w-full flex flex-col space-y-3">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <span className="text-xs font-bold text-amber-900/80 dark:text-amber-200/80">
                    {t('AAC Sensory Board · Tap to Speak')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setChildView('aac')}
                  className={`text-xs font-black flex items-center gap-1 cursor-pointer px-3 py-1 rounded-xl transition-all ${themeStyles.headerButton}`}
                >
                  <span>{t('Full Vocabulary Board')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Recessed Silicone Tray Base */}
              <div className="p-3 sm:p-5 rounded-[32px] bg-[#EFE9DF] dark:bg-stone-800/80 border border-[#E0D8CB] dark:border-stone-700 shadow-[inset_0_3px_8px_rgba(0,0,0,0.06),0_2px_12px_rgba(0,0,0,0.02)]">
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  {TACTILE_AAC_TILES.map((tile) => (
                    <div 
                      key={tile.id}
                      className="aspect-square rounded-[24px] bg-[#E4DDD0] dark:bg-stone-700 p-1 shadow-[inset_0_2px_5px_rgba(0,0,0,0.12)] flex items-center justify-center"
                    >
                      <AccessibleTile
                        variant="aac"
                        label={t(tile.label)}
                        speechText={t(tile.speechText || tile.label)}
                        category={getGrammaticalCategoryLabel(tile.colorType)}
                        onClick={() => handleTactileTileClick(tile)}
                        className="w-full h-full rounded-[22px] bg-[#FCF9F2] dark:bg-stone-800 hover:bg-white text-stone-900 dark:text-stone-100 flex flex-col items-center justify-between p-2 sm:p-2.5 transition-all cursor-pointer shadow-[0_5px_12px_rgba(0,0,0,0.06),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)] active:shadow-[inset_0_2px_6px_rgba(0,0,0,0.18)] active:scale-95 border border-[#EBE3D5] dark:border-stone-700 group overflow-hidden"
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
                          <div aria-hidden="true" className="hidden w-8 h-8 items-center justify-center select-none pointer-events-none">
                            <RoutineStickerIcon emoji={tile.emoji} className="w-8 h-8 object-contain" />
                          </div>
                        </div>
                        <span className="font-black text-[11px] sm:text-xs md:text-sm text-stone-900 dark:text-stone-100 tracking-tight text-center leading-tight line-clamp-2 px-0.5 shrink-0 mt-0.5">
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
                    <span className="font-extrabold flex items-center gap-1.5 break-words">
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
          );
        }

        return (
          <div key={widget.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full">
            <button
              type="button"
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
              type="button"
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
              type="button"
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
        );

      case 'routine_schedule':
        return (
          <div key={widget.id} className="w-full h-full flex flex-col">
            {renderRoutineScheduleCard(true)}
          </div>
        );

      case 'pie_timer':
        return (
          <button
            key={widget.id}
            type="button"
            onClick={() => {
              setShowPieTimerModal(true);
              playChime('tap');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t('Visual Pie Clock')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
                    {t('Timer')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {t('Time Timer analog visual countdown disk')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-sky-100/70 dark:bg-sky-950/60 border border-sky-300/60 dark:border-sky-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                <CountdownTimerSticker className="w-full h-full object-contain" />
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  5m
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  10m
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  15m
                </span>
              </div>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors flex items-center gap-0.5">
                <span>{t('Start timer')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'five_point_scale':
        return (
          <button
            key={widget.id}
            type="button"
            onClick={() => {
              setShowFivePointModal(true);
              playChime('tap');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t('5-Point Emotional Scale')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    {t('Regulation')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {t('Thermometer & calming regulation tools')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-100/70 dark:bg-amber-950/60 border border-amber-300/60 dark:border-amber-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                <ThermometerSticker className="w-full h-full object-contain" />
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shadow-2xs" title="1 - Great" />
                <span className="w-3.5 h-3.5 rounded-full bg-teal-500 shadow-2xs" title="2 - Good" />
                <span className="w-3.5 h-3.5 rounded-full bg-amber-400 shadow-2xs" title="3 - Okay" />
                <span className="w-3.5 h-3.5 rounded-full bg-orange-500 shadow-2xs" title="4 - Tough" />
                <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shadow-2xs" title="5 - Overload" />
              </div>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors flex items-center gap-0.5">
                <span>{t('Check in')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'fidget_toys':
        return (
          <button
            key={widget.id}
            type="button"
            onClick={() => {
              setShowFidgetModal(true);
              playChime('tap');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t('Fidget Corner & Stimming')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                    {t('Sensory')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {t('Bubble pop, sand ripple, marble & spinner')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-purple-100/70 dark:bg-purple-950/60 border border-purple-300/60 dark:border-purple-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                <FidgetBubblesSticker className="w-full h-full object-contain" />
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  🫧 {t('Pop It')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  🌀 {t('Spinner')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  🌊 {t('Sand')}
                </span>
              </div>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors flex items-center gap-0.5">
                <span>{t('Play toys')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'decision_wheel':
        return (
          <button
            key={widget.id}
            type="button"
            onClick={() => {
              setShowDecisionWheelModal(true);
              playChime('tap');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t('Decision Wheel')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-pink-100 dark:bg-pink-950/60 text-pink-900 dark:text-pink-300 border border-pink-300 dark:border-pink-800">
                    {t('Choices')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {t('Spin to break choice paralysis')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-pink-100/70 dark:bg-pink-950/60 border border-pink-300/60 dark:border-pink-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                <DecisionWheelSticker className="w-full h-full object-contain" />
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  🎯 {t('Activity')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  🍎 {t('Snack')}
                </span>
              </div>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-pink-700 dark:group-hover:text-pink-300 transition-colors flex items-center gap-0.5">
                <span>{t('Spin wheel')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'medication_tracker':
        return (
          <button
            key={widget.id}
            type="button"
            onClick={() => {
              setShowMedicationModal(true);
              playChime('tap');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t('Medication Reminders')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                    {medications.length} {t('Active')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {t('Upcoming scheduled doses & supply tracking')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-rose-100/70 dark:bg-rose-950/60 border border-rose-300/60 dark:border-rose-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                <MedicationSticker className="w-full h-full object-contain" />
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-rose-800 dark:text-rose-300">
                  💊 {medications.length === 0 ? t('No doses pending') : `${medications.length} ${t('scheduled')}`}
                </span>
              </div>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-rose-700 dark:group-hover:text-rose-300 transition-colors flex items-center gap-0.5">
                <span>{t('View schedule')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'spoon_budget':
        return (
          <button
            key={widget.id}
            type="button"
            onClick={() => {
              setShowSpoonModal(true);
              playChime('tap');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t('Spoon Energy Budget')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    {todaySpoonEntry ? `${todaySpoonEntry.totalSpoons - todaySpoonEntry.usedSpoons}/${todaySpoonEntry.totalSpoons}` : '8/12'} {t('Spoons')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {todaySpoonEntry ? t('Morning stamina budget & pacing') : t('Track energy & prevent burnout')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-100/70 dark:bg-emerald-950/60 border border-emerald-300/60 dark:border-emerald-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                <SpoonSticker className="w-full h-full object-contain" />
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {Array.from({ length: 8 }).map((_, i) => {
                  const activeSpoons = todaySpoonEntry ? todaySpoonEntry.totalSpoons - todaySpoonEntry.usedSpoons : 6;
                  const isActive = i < Math.min(8, activeSpoons);
                  return (
                    <span
                      key={i}
                      className={`w-4 h-2 rounded-full transition-colors ${
                        isActive ? 'bg-emerald-500 shadow-2xs' : 'bg-stone-200 dark:bg-stone-700'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors flex items-center gap-0.5">
                <span>{t('Open budget')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'mood_journal':
        return (
          <button
            key={widget.id}
            type="button"
            onClick={() => {
              setShowMoodJournalModal(true);
              playChime('tap');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t('Mood Journal & Triggers')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    {moodJournalEntries.length} {t('Entries')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {t('Deep feelings, triggers & reflection diary')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-100/70 dark:bg-amber-950/60 border border-amber-300/60 dark:border-amber-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                {isTurtleTheme ? (
                  <TurtleSeedlingSticker className="w-full h-full object-contain" />
                ) : (
                  <MoodJournalSticker className="w-full h-full object-contain" />
                )}
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  😊 {t('Happy')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  😌 {t('Calm')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  ⚡ {t('Energy')}
                </span>
              </div>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors flex items-center gap-0.5">
                <span>{t('Log mood')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'communication_passport':
        return (
          <button
            key={widget.id}
            type="button"
            onClick={() => {
              setShowPassportModal(true);
              playChime('tap');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t('Communication Passport')}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                    {t('Support')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {t('1-page summary for teachers, doctors & dentists')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-blue-100/70 dark:bg-blue-950/60 border border-blue-300/60 dark:border-blue-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                <IdCardSticker className="w-full h-full object-contain" />
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  📋 {t('Support Plan')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  🖨️ {t('Printable')}
                </span>
              </div>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors flex items-center gap-0.5">
                <span>{t('View card')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'adventure_spotlight':
        return (
          <button
            type="button"
            key={widget.id}
            aria-label={`Life adventure prep: ${t(todaysAdventure.title)}`}
            onClick={() => {
              if ((!adventures || adventures.length === 0) && addAdventure) {
                addAdventure(DEFAULT_SPOTLIGHT_ADVENTURE);
              }
              setActiveAdventureId?.(todaysAdventure.id);
              setChildView('adventures');
            }}
            className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
          >
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                    {t(todaysAdventure.title)}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    {t('Social Story')}
                  </span>
                </div>
                <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                  {todaysAdventure.summary ? t(todaysAdventure.summary) : t('Walkthrough, sensory guide & confidence tips.')}
                </p>
              </div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-100/70 dark:bg-amber-950/60 border border-amber-300/60 dark:border-amber-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                <RoutineStickerIcon
                  emoji={todaysAdventure.stickerSrc || todaysAdventure.emoji}
                  title={todaysAdventure.title}
                  className="w-full h-full object-contain drop-shadow-2xs"
                />
              </div>
            </div>
            <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300">
                ✨ {t('Practice social situations')}
              </span>
              <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors flex items-center gap-0.5">
                <span>{t('Start prep')}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        );

      case 'soundscape':
        return (
          <div key={widget.id} className="w-full h-full flex flex-col">
            <SoundscapeWidget isFullWidth={isFullWidth} />
          </div>
        );

      case 'caregiver_communication': {
        return (
          <div key={widget.id} className="w-full h-full flex flex-col">
            <CaregiverChatWidget
              isFullWidth={isFullWidth}
              onOpenHub={() => {
                setShowCaregiverAlertModal(true);
                playChime('tap');
              }}
            />
          </div>
        );
      }

      case 'device_widgets': {
        return (
          <CaregiverLockShield
            key={widget.id}
            title="Home Screen Widgets"
            onUnlocked={() => {
              setShowWidgetStudioModal(true);
              playChime('tap');
            }}
            className="w-full h-full flex flex-col"
          >
            <button
              type="button"
              className={`${themeStyles.card} w-full h-full flex flex-col justify-between p-4 sm:p-5 rounded-3xl transition-all hover:shadow-md cursor-pointer group`}
              title={userPersona === 'adult' ? t('Home Screen & Device Widgets') : t('Home Screen & Device Widgets (Protected)')}
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-sm sm:text-base leading-snug text-stone-900 dark:text-stone-100">
                      {t('Device & Home Screen Widgets')}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700">
                      {t('Studio')}
                    </span>
                  </div>
                  <p className={`text-xs ${themeStyles.headerSubtext} font-medium mt-0.5 line-clamp-1`}>
                    {t('Design and customize widget cards for your phone or tablet')}
                  </p>
                </div>
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-100/70 dark:bg-amber-950/60 border border-amber-300/60 dark:border-amber-800/60 p-2 shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform shadow-2xs">
                  <Smartphone className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
              <div className="w-full mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-stone-600 dark:text-stone-400">
                  📱 {t('1-Tap Launcher Cards')}
                </span>
                <span className="text-[10px] font-black text-stone-500 dark:text-stone-400 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors flex items-center gap-0.5">
                  <span>{t('Open studio')}</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          </CaregiverLockShield>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col flex-1 pb-24 max-w-7xl mx-auto w-full px-2 sm:px-4 py-2 select-none">
      
      {/* ============================================================== */}
      {/* MOBILE EXECUTIVE FLOATING HOMEPAGE (< md screens)              */}
      {/* ============================================================== */}
      <div className="block md:hidden w-full max-w-md mx-auto space-y-3.5 pb-28 pt-1">
        {/* 2. ACTION PILLS ROW */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          <CaregiverLockShield
            title="Customize Dashboard"
            onUnlocked={() => {
              setShowDashboardCustomizer(true);
            }}
          >
            <button
              type="button"
              className={`w-full min-w-0 overflow-hidden ${currentTheme?.palette?.primaryBg || "bg-amber-400 dark:bg-amber-500"} ${currentTheme?.palette?.primaryHover || "hover:bg-amber-500"} text-white font-black text-[8.5px] xs:text-[9.5px] sm:text-[11px] py-2 px-0.5 sm:px-1 rounded-2xl flex flex-col items-center gap-1 shadow-sm active:translate-y-[2px] active:shadow-none transition-all cursor-pointer`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-90 shrink-0" />
              <span className="truncate max-w-full text-center leading-none px-0.5">{t('Customize')}</span>
            </button>
          </CaregiverLockShield>

          <CaregiverLockShield
            title="Home Screen Widgets"
            onUnlocked={() => {
              setShowWidgetStudioModal(true);
              playChime('tap');
            }}
          >
            <button
              type="button"
              className="w-full min-w-0 overflow-hidden bg-white dark:bg-slate-900 border border-[#E8DFC2] dark:border-slate-800 text-stone-700 dark:text-stone-200 font-bold text-[8.5px] xs:text-[9.5px] sm:text-[11px] py-2 px-0.5 sm:px-1 rounded-2xl flex flex-col items-center gap-1 shadow-[0_2px_0_#E2D7C3] active:translate-y-[2px] active:shadow-none transition-all hover:bg-stone-50 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="truncate max-w-full text-center leading-none px-0.5">{t('Widgets')}</span>
            </button>
          </CaregiverLockShield>

          <button
            type="button"
            onClick={() => {
              setShowThemeModal(true);
              playChime('tap');
            }}
            className="w-full min-w-0 overflow-hidden bg-white dark:bg-slate-900 border border-[#E8DFC2] dark:border-slate-800 text-stone-700 dark:text-stone-200 font-bold text-[8.5px] xs:text-[9.5px] sm:text-[11px] py-2 px-0.5 sm:px-1 rounded-2xl flex flex-col items-center gap-1 shadow-[0_2px_0_#E2D7C3] active:translate-y-[2px] active:shadow-none transition-all hover:bg-stone-50 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-600 shrink-0" />
            <span className="truncate max-w-full text-center leading-none px-0.5">{t('Theme')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowCaregiverAlertModal(true);
              playChime('tap');
            }}
            className="w-full min-w-0 overflow-hidden bg-white dark:bg-slate-900 border border-[#E8DFC2] dark:border-slate-800 text-stone-700 dark:text-stone-200 font-bold text-[8.5px] xs:text-[9.5px] sm:text-[11px] py-2 px-0.5 sm:px-1 rounded-2xl flex flex-col items-center gap-1 shadow-[0_2px_0_#E2D7C3] active:translate-y-[2px] active:shadow-none transition-all hover:bg-stone-50 cursor-pointer"
            title={t('Caregiver Alerts')}
            aria-label={t('Caregiver Alerts')}
          >
            <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 shrink-0" />
            <span className="truncate max-w-full text-center leading-none px-0.5">{t('Alerts')}</span>
          </button>
        </div>

        {/* PLANS CHANGED BANNER (If Active) */}
        {plansChanged.active && (
          <button
            type="button"
            aria-label={`Plans changed. New Plan: ${t(plansChanged.newPlanTitle)}. Tap to see calm plan.`}
            onClick={() => setShowPlansChangedModal(true)}
            className="w-full bg-amber-100/95 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-700/60 rounded-3xl p-4 flex items-center justify-between shadow-xs active:scale-98 transition-all cursor-pointer text-left"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <PlansChangeStorySticker size={36} className="w-9 h-9 shrink-0 drop-shadow-xs" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white font-bold text-xs whitespace-nowrap shrink-0">
                    {t('Plans Changed')}
                  </span>
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200 truncate">{t('Tap to see calm plan')}</span>
                </div>
                <h2 className="text-sm font-black text-amber-950 dark:text-amber-100 mt-0.5 truncate">
                  {t('New Plan')}: {t(plansChanged.newPlanTitle)}
                </h2>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 ml-2" />
          </button>
        )}

        {/* Daily Welcome Greeting: Always ON on Mobile */}
        {renderDailyWelcomeGreeting(true)}

        {enabledWidgets.filter((w) => w.id !== 'mascot_companion').length === 0 ? (
          renderEmptyDashboardCard()
        ) : (
          <div className="space-y-3.5">
            {enabledWidgets
              .filter((w) => w.id !== 'mascot_companion')
              .map((w) => (
                <div key={w.id} className="w-full">
                  {renderWidgetCard(w, true)}
                </div>
              ))}
          </div>
        )}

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
          {/* PROMINENT CUSTOMIZE DASHBOARD BUTTON (Admin Clutter Shield Protected) */}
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

          {/* HOME SCREEN & DEVICE WIDGETS STUDIO BUTTON */}
          <CaregiverLockShield
            title="Home Screen Widgets"
            onUnlocked={() => {
              setShowWidgetStudioModal(true);
              playChime('tap');
            }}
          >
            <button
              type="button"
              aria-label="Design and customize device widgets"
              className={`px-3.5 sm:px-4 py-2.5 min-h-[44px] rounded-xl ${themeStyles.headerButton} border border-amber-300/60 font-black text-xs sm:text-sm flex items-center gap-2 shadow-xs active:scale-95 cursor-pointer transition-all shrink-0 focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none`}
              title={userPersona === 'adult' ? t('Home Screen & Device Widgets') : t('Home Screen & Device Widgets (Protected)')}
            >
              <Smartphone className="w-4 h-4 text-amber-700 dark:text-amber-300 opacity-90" aria-hidden="true" />
              <span>{t('Device Widgets')}</span>
            </button>
          </CaregiverLockShield>

          {/* Guide on how to add/customize widgets */}
          <button
            type="button"
            aria-label={t('Guide on how to add and customize widgets')}
            onClick={() => {
              setShowTabGuide(true);
              playChime('tap');
            }}
            className={`px-3 py-2.5 min-h-[44px] rounded-xl ${themeStyles.headerButton} shadow-xs active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 focus-visible:ring-4 focus-visible:ring-amber-500/70 focus-visible:outline-none font-bold text-xs`}
            title={t('Widget Guide')}
          >
            <HelpCircle className="w-4 h-4 text-amber-700 dark:text-amber-300 stroke-[2.2]" aria-hidden="true" />
            <span className="hidden sm:inline">{t('Guide')}</span>
          </button>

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

          {/* Caregiver Alerts */}
          <button
            type="button"
            aria-label="Caregiver Alerts"
            onClick={() => {
              setShowCaregiverAlertModal(true);
              playChime('tap');
            }}
            className={`p-2.5 min-w-[44px] min-h-[44px] rounded-xl ${themeStyles.headerButton} shadow-xs active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 focus-visible:ring-4 focus-visible:outline-none`}
            title="Caregiver Alerts"
          >
            <Bell className="w-4 h-4 text-rose-500" aria-hidden="true" />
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
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {isDinoTheme ? (
              <DinoRexSticker size={42} className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 drop-shadow-sm" />
            ) : isTurtleTheme ? (
              <TurtleArchedBridgeSticker size={42} className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 drop-shadow-sm" />
            ) : (
              <PlansChangeStorySticker size={42} className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 drop-shadow-sm" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2.5 py-0.5 rounded-full ${isTurtleTheme ? 'bg-emerald-700' : isFrogTheme ? 'bg-lime-700' : (currentTheme?.palette?.primaryBg || 'bg-amber-500')} text-white font-bold text-xs whitespace-nowrap shrink-0`}>
                  {t('Plans Changed')}
                </span>
                <span className={`text-xs font-bold ${isTurtleTheme ? 'text-emerald-800' : isFrogTheme ? 'text-lime-800' : (currentTheme?.palette?.textAccent ? 'opacity-80' : 'text-amber-900')} truncate`}>{t('Tap to see calm plan')}</span>
              </div>
              <h2 className={`text-base sm:text-lg font-black ${isTurtleTheme ? 'text-emerald-950' : isFrogTheme ? 'text-lime-950' : (currentTheme?.palette?.textAccent || 'text-amber-950')} mt-0.5 truncate`}>
                {t('New Plan')}: {t(plansChanged.newPlanTitle)}
              </h2>
            </div>
          </div>
          <ArrowRight className={`w-6 h-6 ${isTurtleTheme ? 'text-emerald-700' : isFrogTheme ? 'text-lime-700' : (currentTheme?.palette?.textAccent || 'text-amber-700')} shrink-0 ml-2`} aria-hidden="true" />
        </button>
      )}

      {/* Daily Welcome Greeting: Always ON on Desktop */}
      {renderDailyWelcomeGreeting(false)}

      {/* 2. MAIN WORKSPACE: 2-Column with Silicone AAC Tray OR Full-Width Bento Grid OR Empty State */}
      {(() => {
        const activeDesktopWidgets = enabledWidgets.filter((w) => w.id !== 'mascot_companion');
        if (activeDesktopWidgets.length === 0) {
          return renderEmptyDashboardCard();
        }

        const isFeatureWidget = (id: string) => {
          return ['routine_schedule', 'soundscape', 'caregiver_communication'].includes(id) || (id === 'quick_aac' && isAacActive);
        };

        const getWidgetSpanClass = (widgetId: string, index: number, allWidgets: typeof activeDesktopWidgets) => {
          if (isFeatureWidget(widgetId)) {
            return 'col-span-1 md:col-span-2';
          }

          let blockStart = index;
          while (blockStart > 0 && !isFeatureWidget(allWidgets[blockStart - 1].id)) {
            blockStart--;
          }
          let blockEnd = index;
          while (blockEnd < allWidgets.length - 1 && !isFeatureWidget(allWidgets[blockEnd + 1].id)) {
            blockEnd++;
          }

          const blockLength = blockEnd - blockStart + 1;
          const positionInBlock = index - blockStart;

          // If odd-length block and this is the last one in the block, span 2 columns to fill row flush:
          if (blockLength % 2 === 1 && positionInBlock === blockLength - 1) {
            return 'col-span-1 md:col-span-2';
          }

          return 'col-span-1';
        };

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5 items-stretch">
              {activeDesktopWidgets.map((w, index) => {
                const spanClass = getWidgetSpanClass(w.id, index, activeDesktopWidgets);
                const isFullWidth = spanClass.includes('md:col-span-2');
                return (
                  <div key={w.id} className={`${spanClass} h-full flex flex-col`}>
                    {renderWidgetCard(w, isFullWidth)}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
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
                  <span>＋ {t('Customize Dashboard Widgets')}</span>
                </button>
              </CaregiverLockShield>

              <CaregiverLockShield
                title="Home Screen Widgets"
                onUnlocked={() => {
                  setShowWidgetStudioModal(true);
                  playChime('tap');
                }}
                className="w-full"
              >
                <button
                  type="button"
                  className={`w-full py-3.5 px-4 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] shadow-2xs ${themeStyles.dashedButton}`}
                >
                  <Smartphone className={themeStyles.dashedIcon} />
                  <span>📱 {t('Design Device Widgets')}</span>
                </button>
              </CaregiverLockShield>
            </div>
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

      {/* Guide on how to add/customize home widgets */}
      <TabWidgetGuideModal
        isOpen={showTabGuide}
        onClose={() => setShowTabGuide(false)}
        tabType="home"
        onOpenCustomizer={() => setShowDashboardCustomizer(true)}
      />
    </div>
  );
};
