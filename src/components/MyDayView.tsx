import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ChevronUp, 
  ChevronDown, 
  ChevronRight,
  Play, 
  Check, 
  Plus, 
  RotateCcw, 
  RotateCw,
  Clock, 
  X,
  BookOpen,
  Pause,
  Printer,
  Lock,
  Sun,
  Moon,
  Puzzle,
  SlidersHorizontal,
  Volume2,
  ArrowRight,
  Mic,
  Star,
  Award,
  Zap,
} from 'lucide-react';
import { playChime, speakText, playAudioUrl } from '../utils/audio';
import { FirstThenBoard } from './FirstThenBoard';
import { t, getLanguage } from '../services/translator';
import { Routine, VisualScheduleStep } from '../types';
import { DEFAULT_ROUTINES } from '../data/defaultData';
import { RoutineStickerIcon, BeeMascotSticker } from './icons/JournalStickers';
import { VisualStepPacer } from './VisualStepPacer';
import { 
  getCurrentTimeRoutine,
  getTimePeriodCategory,
  getTimeOrderedCategoryOrder,
  sortRoutinesByTime
} from '../utils/routineTimeHelper';
import { LowSpoonRoutineBanner } from './routine/LowSpoonRoutineBanner';
import { isStepEssential, getStepSpoonCost } from '../utils/spoonHelper';


const ToothIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="0.5"
  >
    <path d="M7 2C4.5 2 2.5 4 2.5 6.5C2.5 9 3.5 12 4.5 15C5.5 18 6 22 7.5 22C9 22 9.5 19 10 16C10.5 13 11 13 12 13C13 13 13.5 13 14 16C14.5 19 15 22 16.5 22C18 22 18.5 18 19.5 15C20.5 12 21.5 9 21.5 6.5C21.5 4 19.5 2 17 2C14.5 2 13.5 3.5 12 3.5C10.5 3.5 9.5 2 7 2Z" />
  </svg>
);

const getCategoryIcon = (categoryId: string) => {
  switch (categoryId) {
    case 'morning':
      return <Sun className="w-4 h-4 text-amber-700" />;
    case 'school':
      return <BookOpen className="w-4 h-4 text-sky-700" />;
    case 'after-school':
    case 'evening':
      return <Sun className="w-4 h-4 text-amber-800" />;
    case 'bedtime':
      return <Moon className="w-4 h-4 text-indigo-700" />;
    default:
      return <Puzzle className="w-4 h-4 text-rose-700" />;
  }
};

const getCategoryIconStyle = (categoryId: string) => {
  switch (categoryId) {
    case 'morning':
      return 'bg-[#FFF4DC] border-amber-200/80';
    case 'school':
      return 'bg-[#EBF5FF] border-sky-200/80';
    case 'after-school':
    case 'evening':
      return 'bg-[#FFF0D4] border-amber-200/80';
    case 'bedtime':
      return 'bg-[#EEF2FF] border-indigo-200/80';
    default:
      return 'bg-[#FFEBEB] border-rose-200/80';
  }
};

const renderRoutineCardIcon = (routine: Routine) => {
  return <RoutineStickerIcon emoji={routine.emoji} title={routine.title} className="w-10 h-10 object-contain" />;
};

const getRoutineCardIconBoxStyle = (routine: Routine) => {
  return 'bg-[#FFF9EE] dark:bg-slate-800 border-amber-200/80 dark:border-slate-700';
};

interface MyDayViewProps {
  selectedCalendarDate?: Date;
  selectedRoutineId?: string;
  onSelectRoutineId?: (id: string) => void;
  onOpenTemplatesLibrary?: () => void;
  onOpenCustomizer?: (initial?: Partial<Routine>) => void;
}

export const MyDayView: React.FC<MyDayViewProps> = ({
  selectedCalendarDate,
  selectedRoutineId: selectedRoutineIdProp,
  onSelectRoutineId,
  onOpenTemplatesLibrary,
  onOpenCustomizer,
}) => {
  const {
    routines,
    setShowScheduleSetupModal,
    toggleRoutineStep,
    skipRoutineStepForRest,
    resetRoutine,
    updateRoutine,
    openPrintSchedule,
    activeTheme,
    isPremium,
    triggerUpgrade,
    // Persistent routine timer from context
    activeRoutineTimer,
    startRoutineTimer,
    selectRoutineTimerStep,
    toggleRoutineTimerPlayPause,
    advanceRoutineTimerStep,
    addRoutineTimerGraceTime,
    startRoutineTimerWhenReady,
    stopRoutineTimer,
    isLowSpoonMode,
    lowSpoonViewFilter,
    setShowSpoonModal,
    adaptiveSpoonDepletion,
    routineStreakStats,
    autoAdvanceRoutineSteps,
    toggleAutoAdvanceRoutineSteps,
  } = useApp();

  // Re-render when language changes
  const [, setLangTick] = useState(0);
  useEffect(() => {
    const handleLangChange = () => setLangTick((n) => n + 1);
    window.addEventListener('beeyou_lang_changed', handleLangChange);
    return () => window.removeEventListener('beeyou_lang_changed', handleLangChange);
  }, []);

  // Helper for dynamic routine title formatting (including New Plan)
  const renderRoutineTitle = (title: string) => {
    if (title.includes('New Plan: ')) {
      const planName = title.split('New Plan: ')[1];
      return `${t('New Plan')}: ${t(planName)}`;
    }
    return t(title);
  };

  // Filter out any legacy 20-step routines
  const validRoutines = routines.filter(
    (r) => r.id !== 'routine-school-full' && (r.steps?.length || 0) < 18
  );

  // Target date for time awareness (today vs specific calendar day)
  const isToday = !selectedCalendarDate || selectedCalendarDate.toDateString() === new Date().toDateString();
  const targetDate = isToday ? new Date() : selectedCalendarDate;
  const currentActiveRoutine = getCurrentTimeRoutine(validRoutines, targetDate);
  const currentPeriod = getTimePeriodCategory(targetDate);

  // Set of expanded routine card IDs - starts collapsed for clean overview (Image 2 Match)
  const [expandedRoutineIds, setExpandedRoutineIds] = useState<Set<string>>(new Set());

  // View mode per routine: 'list' (All Steps) | 'first-then' (First-Then Visual Board)
  const [routineViewModes, setRoutineViewModes] = useState<Record<string, 'list' | 'first-then'>>({});

  // Set of collapsed category sections
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());

  // Active Timer routine state derived from persistent context
  const timerRoutine = activeRoutineTimer
    ? validRoutines.find((r) => r.id === activeRoutineTimer.routineId) ||
      routines.find((r) => r.id === activeRoutineTimer.routineId) || null
    : null;
  const timerStepIndex = activeRoutineTimer?.stepIndex ?? 0;
  const timerSecondsLeft = activeRoutineTimer?.secondsLeft ?? 300;
  const timerTotalSeconds = activeRoutineTimer?.totalSeconds ?? 300;
  const isTimerRunning = activeRoutineTimer?.isRunning ?? false;
  const isWaitingForNext = activeRoutineTimer?.isWaitingForNext ?? false;

  // Sync expanded routine when active timer runs or selectedRoutineId is passed
  React.useEffect(() => {
    if (activeRoutineTimer?.routineId) {
      setExpandedRoutineIds((prev) => {
        const next = new Set(prev);
        next.add(activeRoutineTimer.routineId);
        return next;
      });
    }
  }, [activeRoutineTimer?.routineId]);

  React.useEffect(() => {
    if (selectedRoutineIdProp) {
      setExpandedRoutineIds((prev) => {
        const next = new Set(prev);
        next.add(selectedRoutineIdProp);
        return next;
      });
    }
  }, [selectedRoutineIdProp]);

  // Recurrence text helper matching mockup format: "46m · Daily"
  const getRecurrenceText = (assignedDays?: number[]) => {
    if (!assignedDays || assignedDays.length === 0 || assignedDays.length === 7) {
      return 'Daily';
    }
    const isWeekdays =
      assignedDays.length === 5 && [1, 2, 3, 4, 5].every((d) => assignedDays.includes(d));
    if (isWeekdays) return t('Mon - Fri');

    const isWeekends =
      assignedDays.length === 2 && [0, 6].every((d) => assignedDays.includes(d));
    if (isWeekends) return t('Weekends');

    const activeLang = (getLanguage() || 'en').replace('_', '-');
    const dayNames = [0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
      const sampleDate = new Date(2026, 10, 1 + dayIdx);
      try {
        return new Intl.DateTimeFormat(activeLang, { weekday: 'short' })
          .format(sampleDate)
          .replace('.', '')
          .toUpperCase();
      } catch {
        return ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][dayIdx];
      }
    });
    return assignedDays.map((d) => dayNames[d]).join(', ');
  };

  // Total routine duration in minutes
  const getTotalMinutes = (steps: VisualScheduleStep[]) => {
    if (!steps || steps.length === 0) return 15;
    return steps.reduce((acc, s) => acc + (s.durationMin || 5), 0);
  };

  // Toggle dropdown expansion of a routine card
  const toggleRoutineExpanded = (id: string) => {
    setExpandedRoutineIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    if (onSelectRoutineId) {
      onSelectRoutineId(id);
    }
  };

  // Toggle category section collapse
  const toggleCategory = (catKey: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(catKey)) {
        next.delete(catKey);
      } else {
        next.add(catKey);
      }
      return next;
    });
  };

  // Check if routine applies to calendar date
  const isRoutineActiveOnDate = (routine: Routine) => {
    if (!selectedCalendarDate) return true;
    const day = selectedCalendarDate.getDay();
    if (routine.assignedDays === undefined) return true;
    return routine.assignedDays.includes(day);
  };

  // Group routines into clean categories matching mockup style
  const categoryConfigs = [
    { id: 'morning', label: 'Morning', emoji: 'sun', matcher: (r: Routine) => r.category === 'morning' || r.id.includes('morning') || r.id.includes('prep') },
    { id: 'school', label: 'School & Daytime', emoji: 'school', matcher: (r: Routine) => r.category === 'school' || r.id.includes('school') },
    { id: 'after-school', label: 'Afternoon & Evening', emoji: 'home', matcher: (r: Routine) => r.category === 'after-school' || r.category === 'evening' || r.id.includes('evening') || r.id.includes('home') },
    { id: 'bedtime', label: 'Bedtime', emoji: 'moon', matcher: (r: Routine) => r.category === 'bedtime' || r.id.includes('bed') },
    { id: 'custom', label: 'Other Routines', emoji: 'star', matcher: () => true },
  ];

  // Dynamic category ordering: routines relevant to current time of day appear first
  const categoryOrder = getTimeOrderedCategoryOrder(targetDate);
  const orderedCategoryConfigs = [...categoryConfigs].sort((a, b) => {
    const idxA = categoryOrder.indexOf(a.id as any);
    const idxB = categoryOrder.indexOf(b.id as any);
    return (idxA >= 0 ? idxA : 99) - (idxB >= 0 ? idxB : 99);
  });

  // Map routines to categories without duplicating, filtering by active day and sorting chronologically
  const placedRoutineIds = new Set<string>();
  const categorizedGroups = orderedCategoryConfigs.map((cfg) => {
    const groupRoutines = validRoutines.filter((r) => {
      if (placedRoutineIds.has(r.id)) return false;
      if (!isRoutineActiveOnDate(r)) return false;
      if (cfg.matcher(r)) {
        placedRoutineIds.add(r.id);
        return true;
      }
      return false;
    });

    return {
      id: cfg.id,
      label: cfg.label,
      emoji: cfg.emoji,
      routines: sortRoutinesByTime(groupRoutines),
    };
  }).filter((group) => group.routines.length > 0);

  const activeRoutinesForDate = categorizedGroups.flatMap((g) => g.routines);
  const freeUnlockedRoutineId =
    (currentActiveRoutine && activeRoutinesForDate.some((r) => r.id === currentActiveRoutine.id)
      ? currentActiveRoutine.id
      : activeRoutinesForDate[0]?.id) || validRoutines[0]?.id;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 pb-[calc(env(safe-area-inset-bottom,0px)+6.5rem)] sm:pb-32 select-none">
      {/* Visual Step Pacer Banner (if activated via Play ▶ button) */}
      {timerRoutine && (
        <VisualStepPacer
          routine={timerRoutine}
          stepIndex={timerStepIndex}
          secondsLeft={timerSecondsLeft}
          totalSeconds={timerTotalSeconds}
          isRunning={isTimerRunning}
          isWaitingForNext={isWaitingForNext}
          onTogglePlayPause={toggleRoutineTimerPlayPause}
          onAdvanceStep={advanceRoutineTimerStep}
          onAddGraceTime={addRoutineTimerGraceTime}
          onStartWhenReady={startRoutineTimerWhenReady}
          onClose={stopRoutineTimer}
          onSelectStepIndex={(idx) => selectRoutineTimerStep(timerRoutine, idx)}
        />
      )}

      {/* Empty State when schedule is completely empty */}
      {validRoutines.length === 0 ? (
        <div className="bg-white/90 dark:bg-slate-900/90 rounded-[2.5rem] p-6 sm:p-10 border-2 border-dashed border-[#E0D8CB] dark:border-slate-800 text-center space-y-4 shadow-xs">
          <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-3xl bg-[#FCF9F2] dark:bg-slate-800/80 border-2 border-[#EFE9DF] dark:border-slate-700 p-3 sm:p-4 flex items-center justify-center shadow-inner">
            <BeeMascotSticker size={72} className="w-full h-full object-contain drop-shadow-sm select-none" />
          </div>
          <div>
            <h4 className="text-lg sm:text-xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
              {t('What do you want on your schedule?')}
            </h4>
            <p className="text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-300 max-w-md mx-auto mt-1 leading-relaxed">
              {t('Your visual schedule is currently empty. Choose which routines you want to turn on, or learn how to add custom schedules.')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-xs sm:max-w-md mx-auto pt-2 px-2">
            <button
              type="button"
              onClick={() => {
                setShowScheduleSetupModal(true);
                playChime('tap');
              }}
              className="w-full sm:w-auto py-3.5 px-6 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-sm sm:text-base shadow-[0_4px_14px_rgba(245,184,101,0.35),inset_0_1.5px_0.5px_rgba(255,255,255,0.8)] transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
            >
              <SlidersHorizontal className="w-4 h-4 stroke-[2.5]" />
              <span>{t('Choose Routines')}</span>
            </button>

            {onOpenCustomizer && (
              <button
                type="button"
                onClick={() => {
                  onOpenCustomizer();
                  playChime('tap');
                }}
                className="w-full sm:w-auto py-3 px-5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-stone-50 text-stone-800 dark:text-stone-200 border-2 border-[#E0D8CB] dark:border-slate-700 font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>{t('New Routine')}</span>
              </button>
            )}

            {onOpenTemplatesLibrary && (
              <button
                type="button"
                onClick={() => {
                  onOpenTemplatesLibrary();
                  playChime('tap');
                }}
                className="w-full sm:w-auto py-3 px-5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-stone-50 text-sky-800 dark:text-sky-300 border-2 border-[#E0D8CB] dark:border-slate-700 font-black text-xs sm:text-sm shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              >
                <BookOpen className="w-4 h-4" />
                <span>{t('Browse Packs')}</span>
              </button>
            )}
          </div>
        </div>
      ) : categorizedGroups.length === 0 ? (
        <div className="bg-white rounded-[2.5rem] p-8 sm:p-12 border-2 border-stone-200 text-center space-y-3 shadow-xs">
          <div className={`w-16 h-16 mx-auto rounded-3xl ${activeTheme?.palette?.primaryLight || 'bg-amber-50'} border ${activeTheme?.palette?.primaryBorder || 'border-amber-200'} flex items-center justify-center`}>
            <Sun className="w-8 h-8 text-amber-500" />
          </div>
          <h4 className="text-base sm:text-lg font-black text-stone-900">
            {t('No Routines Scheduled for This Day')}
          </h4>
          <p className="text-xs sm:text-sm font-semibold text-stone-500 max-w-sm mx-auto">
            {t('All routines are turned off for today. You can tap "Edit Days" above to activate routines, or browse pre-built templates.')}
          </p>
        </div>
      ) : null}

      {/* Gentle Routine Momentum & Streak Banner */}
      {validRoutines.length > 0 && routineStreakStats && (
        <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-2 border-amber-300/80 dark:border-amber-700/60 rounded-3xl p-3.5 px-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_2px_12px_rgba(245,184,101,0.08)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300/80 dark:border-amber-600/80 flex items-center justify-center shrink-0 shadow-2xs">
              <Award className="w-5 h-5 text-amber-700 dark:text-amber-300 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-100">
                  {routineStreakStats.currentStreakDays > 0
                    ? `${routineStreakStats.currentStreakDays}-${t('Day Gentle Streak')}`
                    : t('Daily Routine Momentum')}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900/80 text-amber-950 dark:text-amber-200 text-[10px] font-black">
                  {routineStreakStats.completedDaysThisWeek} / 7 {t('days this week')}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-amber-900/80 dark:text-amber-300/80 mt-0.5">
                {t('Every completed step builds autonomy at your own pace. Great work!')}
              </p>
            </div>
          </div>

          {/* Hands-Free Auto-Advance Toggle Pill */}
          <button
            type="button"
            onClick={toggleAutoAdvanceRoutineSteps}
            className={`self-start sm:self-center px-3 py-1.5 rounded-xl border text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 touch-manipulation active:scale-95 shadow-2xs ${
              autoAdvanceRoutineSteps
                ? 'bg-amber-500 text-white border-amber-600'
                : 'bg-white/80 dark:bg-slate-800 text-stone-700 dark:text-stone-300 border-amber-200 dark:border-slate-700 hover:bg-white'
            }`}
            title={t('Automatically advance to the next step when a timer runs out')}
          >
            <Zap className={`w-3.5 h-3.5 ${autoAdvanceRoutineSteps ? 'fill-current' : 'text-amber-600'}`} />
            <span>{t('Hands-Free Timer')}: {autoAdvanceRoutineSteps ? t('ON') : t('OFF')}</span>
          </button>
        </div>
      )}

      {/* Low Spoon / Gentle Energy Mode Banner */}
      {validRoutines.length > 0 && (
        <LowSpoonRoutineBanner onOpenSpoonBudget={() => setShowSpoonModal(true)} />
      )}

      {/* Routine Category Sections */}
      {categorizedGroups.map((group) => {
        const isCollapsed = collapsedCategories.has(group.id);
        const isCurrentPeriod = isToday && group.id === currentPeriod;

        return (
          <section key={group.id} className="space-y-3">
            {/* Section Header: Image 2 Match Full-Width Pill Banner */}
            <div
              onClick={() => toggleCategory(group.id)}
              className="w-full bg-[#FFF9EE] dark:bg-slate-900/90 border-2 border-amber-200/90 dark:border-slate-800 rounded-2xl p-2.5 px-3.5 flex items-center justify-between cursor-pointer hover:bg-[#FFF5DF] dark:hover:bg-slate-800 transition-all select-none shadow-2xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${getCategoryIconStyle(group.id)}`}>
                  {getCategoryIcon(group.id)}
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-stone-900 dark:text-stone-100 font-extrabold text-sm">
                    {t(group.label)}
                  </span>
                  <span className="text-stone-400 font-bold">•</span>
                  <span className="text-stone-700 dark:text-stone-300 font-extrabold text-sm">
                    {group.routines.length}
                  </span>
                  {isCurrentPeriod && (
                    <span className="ml-1.5 px-2.5 py-0.5 rounded-full bg-[#DCF3B5] dark:bg-emerald-950/80 text-lime-900 dark:text-emerald-300 border border-lime-300 dark:border-emerald-700/60 font-black text-xs inline-flex items-center gap-1 shadow-2xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                      <span>{t('Now')}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isPremium && routines.length >= 1) {
                      triggerUpgrade('BeeYou Basic includes 1 free daily active routine. Upgrade to BeeYou Plus to unlock our library of pre-built 1-tap routine packs and unlimited routines!');
                      return;
                    }
                    onOpenCustomizer?.({ category: group.id as any });
                  }}
                  className="w-7 h-7 rounded-lg bg-white/80 dark:bg-slate-800 border border-amber-200/80 text-stone-600 dark:text-stone-300 hover:text-stone-900 flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
                  title={t('Add routine')}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {isCollapsed ? (
                  <ChevronDown className="w-4 h-4 text-stone-500 stroke-[2.5]" />
                ) : (
                  <ChevronUp className="w-4 h-4 text-stone-500 stroke-[2.5]" />
                )}
              </div>
            </div>

            {/* Routine Cards in this category */}
            {!isCollapsed && (
              <div className="space-y-3.5">
                {group.routines.map((routine) => {
                  const isExpanded = expandedRoutineIds.has(routine.id);
                  const isLocked = !isPremium && routine.id !== freeUnlockedRoutineId;
                  const isCurrentRoutine = isToday && routine.id === currentActiveRoutine?.id;
                  const totalMinutes = getTotalMinutes(routine.steps);
                  const recurrenceText = getRecurrenceText(routine.assignedDays);
                  const completedCount = routine.steps.filter((s) => s.completed).length;

                  return (
                    <div
                      key={routine.id}
                      className={`bg-white dark:bg-slate-900 rounded-[28px] p-3.5 sm:p-4 shadow-2xs border-2 transition-all ${
                        isCurrentRoutine
                          ? 'border-amber-400 ring-2 ring-amber-400/40 shadow-md'
                          : 'border-amber-200/90 dark:border-slate-800'
                      }`}
                    >
                      {/* Collapsed Routine Header: 48x48 Icon Box + Title/Meta + Dark Play Button (Image 2 Match) */}
                      <div
                        className="flex items-center justify-between gap-3 cursor-pointer select-none"
                        onClick={() => {
                          if (isLocked) {
                            triggerUpgrade('BeeYou Basic includes 1 free daily active routine. Upgrade to BeeYou Plus to unlock our library of pre-built 1-tap routine packs and unlimited routines!');
                            return;
                          }
                          toggleRoutineExpanded(routine.id);
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {/* 48x48 Clean Rounded Icon Container */}
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs ${getRoutineCardIconBoxStyle(routine)}`}>
                            {renderRoutineCardIcon(routine)}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-100 tracking-tight break-words leading-snug">
                                {renderRoutineTitle(routine.title)}
                              </h3>
                              {isCurrentRoutine && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black border border-amber-500/70 inline-flex items-center gap-1 shadow-2xs shrink-0">
                                  <span className="w-1.5 h-1.5 rounded-full bg-stone-950 inline-block animate-ping" />
                                  <span>{t('Now')}</span>
                                </span>
                              )}
                            </div>
                            <div className="text-xs sm:text-sm font-semibold text-stone-500 dark:text-stone-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                              {routine.time && (
                                <>
                                  <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                  <span className="text-stone-700 dark:text-stone-300 font-bold">{routine.time}</span>
                                  <span>•</span>
                                </>
                              )}
                              <span>{totalMinutes}{t('m')}</span>
                              <span>•</span>
                              <RotateCw className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                              <span>{t(recurrenceText)}</span>
                              {routineStreakStats?.routineCountsThisWeek?.[routine.id] ? (
                                <>
                                  <span>•</span>
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 text-[10px] font-black shadow-2xs">
                                    <Award className="w-2.5 h-2.5 text-amber-600" />
                                    <span>{routineStreakStats.routineCountsThisWeek[routine.id]}x {t('this week')}</span>
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        {/* Circular Dark Charcoal Play Button or Lock Plus Button */}
                        {isLocked ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerUpgrade('BeeYou Basic includes 1 free daily active routine. Upgrade to BeeYou Plus to unlock our library of pre-built 1-tap routine packs and unlimited routines!');
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-black shadow-xs cursor-pointer active:scale-95 transition-all shrink-0"
                            title={t('Unlock with BeeYou Plus')}
                          >
                            <Lock className="w-3.5 h-3.5 text-amber-700" />
                            <span>Plus</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startRoutineTimer(routine);
                            }}
                            className="w-12 h-12 rounded-full bg-[#202738] hover:bg-stone-900 active:scale-95 text-white flex items-center justify-center shadow-md transition-all cursor-pointer shrink-0"
                            title={t('Start Routine Timer')}
                          >
                            <Play className="w-5 h-5 fill-white text-white ml-0.5" />
                          </button>
                        )}
                      </div>

                      {/* Expanded Dropdown Steps List */}
                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-stone-100 space-y-3.5 animate-in fade-in slide-in-from-top-2 duration-200">
                          {/* View Mode Switcher: All Steps (List) vs First-Then Board */}
                          <div className="flex items-center justify-between pb-1 flex-wrap gap-2">
                            <div className="flex items-center gap-1 bg-stone-100 dark:bg-slate-800 p-1 rounded-2xl border border-stone-200/80 dark:border-slate-700">
                              <button
                                type="button"
                                onClick={() => {
                                  playChime('tap');
                                  setRoutineViewModes(prev => ({ ...prev, [routine.id]: 'list' }));
                                }}
                                className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                  (routineViewModes[routine.id] || 'list') === 'list'
                                    ? 'bg-white dark:bg-slate-700 text-stone-900 dark:text-stone-100 shadow-2xs'
                                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800'
                                }`}
                              >
                                {t('All Steps')} ({routine.steps.length})
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  playChime('tap');
                                  setRoutineViewModes(prev => ({ ...prev, [routine.id]: 'first-then' }));
                                }}
                                className={`px-3 py-1 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
                                  routineViewModes[routine.id] === 'first-then'
                                    ? 'bg-white dark:bg-slate-700 text-stone-900 dark:text-stone-100 shadow-2xs'
                                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800'
                                }`}
                              >
                                <span>{t('First-Then')}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="text-[11px] font-bold text-stone-400">
                              {completedCount} of {routine.steps.length} {t('done')}
                            </span>
                          </div>

                          {routineViewModes[routine.id] === 'first-then' ? (
                            <FirstThenBoard
                              routine={routine}
                              onToggleStep={(stepId) => toggleRoutineStep(routine.id, stepId)}
                            />
                          ) : (
                            (() => {
                              const displaySteps = isLowSpoonMode && lowSpoonViewFilter === 'essentials_only'
                                ? routine.steps.filter((s) => isStepEssential(s))
                                : routine.steps;

                              if (isLowSpoonMode && displaySteps.length === 0) {
                                return (
                                  <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center space-y-1 my-2">
                                    <span className="text-sm font-black text-amber-950 dark:text-amber-200 block">
                                      {t('Rest Day Routine')}
                                    </span>
                                    <p className="text-xs text-amber-900/80 dark:text-amber-300 font-medium">
                                      {t('All steps in this routine are optional today. Enjoy saving your energy spoons!')}
                                    </p>
                                  </div>
                                );
                              }

                              return displaySteps.map((step) => {
                                const stepIdx = routine.steps.findIndex((s) => s.id === step.id);
                                const isStepActiveOnTimer =
                                  timerRoutine?.id === routine.id && timerStepIndex === stepIdx;
                                const essential = isStepEssential(step);
                                const spoonCost = getStepSpoonCost(step);
                                const isDimmed = isLowSpoonMode && !essential && lowSpoonViewFilter === 'dim_optional';

                                return (
                                  <div
                                    key={step.id}
                                    onClick={() => selectRoutineTimerStep(routine, stepIdx)}
                                    className={`flex items-center justify-between gap-3 py-2 px-3 rounded-2xl cursor-pointer select-none transition-all group ${
                                      isDimmed
                                        ? 'opacity-60 hover:opacity-100 bg-stone-50/60 dark:bg-slate-800/40 border-2 border-dashed border-stone-200 dark:border-slate-700'
                                        : isStepActiveOnTimer
                                        ? `${activeTheme?.palette?.primaryLight || 'bg-amber-50/90'} border-2 ${activeTheme?.palette?.primaryBorder || 'border-amber-400'} shadow-xs`
                                        : 'hover:bg-stone-50 border-2 border-transparent'
                                    }`}
                                    title={t('Click to put on top timer')}
                                  >
                                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                      {/* Status indicator */}
                                      <div
                                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                                          step.completed
                                            ? 'bg-[#FACC15] text-stone-950 shadow-xs'
                                            : isStepActiveOnTimer
                                            ? `${activeTheme?.palette?.primaryBg || 'bg-amber-400'} text-white ring-2 ring-black/10 shadow-xs animate-pulse`
                                            : 'border-2 border-stone-300 group-hover:border-stone-400 bg-transparent'
                                        }`}
                                      >
                                        {step.completed ? (
                                          <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3] text-stone-950" />
                                        ) : isStepActiveOnTimer ? (
                                          <Play className="w-3.5 h-3.5 fill-white text-white ml-0.5" />
                                        ) : null}
                                      </div>

                                      {/* Custom Hand-Drawn Sticker Icon / Emoji */}
                                      <div className="shrink-0 flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9">
                                        <RoutineStickerIcon
                                          emoji={step.emoji}
                                          title={step.title}
                                          className="w-8 h-8 sm:w-9 sm:h-9 object-contain"
                                        />
                                      </div>

                                      {/* Title & timer badge */}
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span
                                            className={`text-sm sm:text-base font-semibold break-words transition-colors ${
                                              step.completed
                                                ? 'line-through text-stone-400 font-medium'
                                                : isStepActiveOnTimer
                                                ? `${activeTheme?.palette?.textAccent || 'text-amber-950'} font-bold`
                                                : 'text-stone-800 dark:text-stone-100'
                                            }`}
                                          >
                                            {t(step.title)}
                                          </span>

                                          {/* Low Spoon Essential / Optional Badges */}
                                          {isLowSpoonMode && essential && (
                                            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-[10px] font-black border border-amber-300 dark:border-amber-700 flex items-center gap-1 shrink-0">
                                              <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                                              <span>{t('Essential Care')}</span>
                                              <span className="opacity-75">• {spoonCost} {t('spoons')}</span>
                                            </span>
                                          )}

                                          {isLowSpoonMode && !essential && (
                                            <span className="px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-slate-700 text-stone-600 dark:text-stone-300 text-[10px] font-bold border border-stone-300 dark:border-slate-600 shrink-0">
                                              {t('Optional')} ({spoonCost} {t('spoons')})
                                            </span>
                                          )}

                                          {!isLowSpoonMode && adaptiveSpoonDepletion && !step.completed && (
                                            <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-slate-800 text-stone-600 dark:text-stone-300 text-[10px] font-black border border-amber-200 dark:border-slate-700 shrink-0" title={`${spoonCost} spoons`}>
                                              {spoonCost} {t('spoons')}
                                            </span>
                                          )}

                                          {step.completed && step.skippedForRest ? (
                                            <span className="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-200 text-[10px] font-black border border-teal-300 dark:border-teal-700 shrink-0 flex items-center gap-1 shadow-2xs">
                                              <Moon className="w-2.5 h-2.5 text-teal-700 dark:text-teal-300" />
                                              <span>{t('Rested / Energy Saved')}</span>
                                            </span>
                                          ) : step.completed ? (
                                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black border border-emerald-200 shrink-0 flex items-center gap-1">
                                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                                              {t('Already Done')}
                                            </span>
                                          ) : null}
                                          {step.audioDataUrl && (
                                            <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 text-[10px] font-black border border-purple-200 dark:border-purple-800 shrink-0 flex items-center gap-1" title={`${step.audioRecordedBy || 'Caregiver'} Voice Attached`}>
                                              <Mic className="w-2.5 h-2.5 text-purple-600 dark:text-purple-400" />
                                              <span>{step.audioRecordedBy || t('Caregiver Voice')}</span>
                                            </span>
                                          )}
                                          {isStepActiveOnTimer && (
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-wide shrink-0 ${
                                              step.completed
                                                ? `${activeTheme?.palette?.primaryLight || 'bg-amber-100'} ${activeTheme?.palette?.textAccent || 'text-amber-900'} border ${activeTheme?.palette?.primaryBorder || 'border-amber-300'}`
                                                : `${activeTheme?.palette?.badgeBg || 'bg-amber-200/80'} ${activeTheme?.palette?.textAccent || 'text-amber-900'}`
                                            }`}>
                                              {t('On Timer')}
                                            </span>
                                          )}
                                        </div>
                                        {isStepActiveOnTimer && (
                                          <p className={`text-[11px] font-medium mt-0.5 flex items-center gap-1 ${
                                            step.completed ? 'text-emerald-700 font-bold' : (activeTheme?.palette?.textAccent || 'text-amber-700')
                                          }`}>
                                            {step.completed ? (
                                              <>
                                                <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600 shrink-0" />
                                                <span>{t('Already done! Click "Next" on the top timer to continue.')}</span>
                                              </>
                                            ) : (
                                              <span>{t('Click "Done" on the top timer to finish')}</span>
                                            )}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    {/* Actions on the right: Skip/Rest button (for dimmed items), Read Aloud + Duration */}
                                    <div className="flex items-center gap-2 shrink-0">
                                      {isDimmed && !step.completed && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            skipRoutineStepForRest(routine.id, step.id);
                                          }}
                                          className="px-2.5 py-1 rounded-xl bg-teal-100 dark:bg-teal-950/60 hover:bg-teal-200 text-teal-950 dark:text-teal-200 text-[10px] font-black transition cursor-pointer shrink-0 border border-teal-300 dark:border-teal-800 flex items-center gap-1 active:scale-95 shadow-2xs"
                                          title={t('Skip guilt-free for rest (saves spoons)')}
                                        >
                                          <Moon className="w-2.5 h-2.5 text-teal-700 dark:text-teal-300" />
                                          <span>{t('Rest / Skip')}</span>
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          playChime('tap');
                                          if (step.audioDataUrl) {
                                            void playAudioUrl(step.audioDataUrl, step.title);
                                          } else {
                                            speakText(`${t(step.title)}${step.durationMin ? `, ${step.durationMin} minutes` : ''}`);
                                          }
                                        }}
                                        className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
                                          step.audioDataUrl
                                            ? 'bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/70 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700 shadow-2xs'
                                            : 'bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
                                        }`}
                                        title={step.audioDataUrl ? `${t('Play recorded voice')} (${step.audioRecordedBy || t('Caregiver')})` : t('Read step aloud')}
                                      >
                                        <Volume2 className="w-3.5 h-3.5" />
                                      </button>

                                      {isStepActiveOnTimer ? (
                                        <div className={`flex items-center gap-1.5 shrink-0 ${activeTheme?.palette?.primaryBg || 'bg-amber-400'} text-white px-2.5 py-1 rounded-full font-black text-xs shadow-xs animate-pulse`}>
                                          <Clock className="w-3 h-3 text-white" />
                                          <span>{Math.floor(timerSecondsLeft / 60)}:{String(timerSecondsLeft % 60).padStart(2, '0')}</span>
                                        </div>
                                      ) : (
                                        <span className="text-xs sm:text-sm font-semibold shrink-0 text-stone-400">
                                          {step.durationMin || 5}m
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              });
                            })()
                          )}

                          {/* Routine Footer: Completed summary, Print, and Reset */}
                          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 px-2 text-xs font-bold text-stone-400 border-t border-stone-100">
                            <div className="flex items-center gap-2">
                              <span>
                                {completedCount} of {routine.steps.length} {t('completed')}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!isPremium) {
                                    triggerUpgrade('Printing visual schedules, PECS flashcards, and First-Then boards is a BeeYou Plus feature! Start your 15-day free trial.');
                                    return;
                                  }
                                  openPrintSchedule({ mode: 'checklist', routineId: routine.id });
                                  playChime('tap');
                                }}
                                className={`inline-flex items-center gap-1 ${activeTheme?.palette?.textAccent || 'text-amber-700'} hover:opacity-80 ${activeTheme?.palette?.primaryLight || 'bg-amber-50'} hover:opacity-90 px-2 py-0.5 rounded-lg border ${activeTheme?.palette?.primaryBorder || 'border-amber-200/80'} cursor-pointer font-bold transition-all text-[11px] shadow-2xs`}
                                title="Print this routine or PECS cards"
                              >
                                <Printer className="w-3 h-3 opacity-80" />
                                <span>{t('Print Schedule / Cards')}</span>
                                {!isPremium && (
                                  <span className="px-1 py-0.2 rounded bg-amber-200/80 text-amber-950 text-[9px] font-black uppercase">
                                    Plus
                                  </span>
                                )}
                              </button>
                            </div>
                            {completedCount > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  resetRoutine(routine.id);
                                }}
                                className="text-stone-400 hover:text-stone-700 underline cursor-pointer"
                              >
                                {t('Reset all')}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {/* Quick link to Pre-Built Routine Templates (shown when routines exist) */}
      {onOpenTemplatesLibrary && validRoutines.length > 0 && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={onOpenTemplatesLibrary}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl ${activeTheme?.palette?.primaryLight || 'bg-amber-50'} hover:opacity-90 ${activeTheme?.palette?.textAccent || 'text-amber-900'} border ${activeTheme?.palette?.primaryBorder || 'border-amber-200/80'} font-black text-xs transition-all shadow-2xs cursor-pointer active:scale-95`}
          >
            <BookOpen className="w-4 h-4 opacity-80" />
            <span>{t('Browse Pre-Built Routine Templates Library')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
