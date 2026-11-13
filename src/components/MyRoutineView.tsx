import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Calendar as CalendarIcon, 
  Compass, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Sun, 
  Star,
  BookOpen,
  Plus,
  Check,
  CalendarDays,
  Printer,
  Crown,
  SlidersHorizontal,
  HelpCircle,
  Layers
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { MyDayView } from './MyDayView';
const AdventuresView = lazy(() => import('./AdventuresView').then((m) => ({ default: m.AdventuresView })));
const SkillsView = lazy(() => import('./SkillsView').then((m) => ({ default: m.SkillsView })));
import { RoutineCalendarStrip } from './RoutineCalendarStrip';
const RoutineTemplatesLibrary = lazy(() => import('./RoutineTemplatesLibrary').then((m) => ({ default: m.RoutineTemplatesLibrary })));
const RoutineCustomizerModal = lazy(() => import('./RoutineCustomizerModal').then((m) => ({ default: m.RoutineCustomizerModal })));
import { Routine, RoutineTemplate } from '../types';
import { getCurrentTimeRoutine } from '../utils/routineTimeHelper';
import { t } from '../services/translator';
import { TurtleArchedBridgeSticker, DinoRexSticker, BeeMascotSticker, FrogMascotSticker } from './icons/JournalStickers';
import { TabWidgetGuideModal } from './common/TabWidgetGuideModal';

export const MyRoutineView: React.FC = () => {
  const {
    routines,
    setRoutines,
    showScheduleSetupModal,
    setShowScheduleSetupModal,
    isPremium,
    triggerUpgrade,
    addRoutine,
    updateRoutine,
    plansChanged,
    setShowPlansChangedModal,
    setShowPieTimerModal,
    setShowMorningBrief,
    enabledFeatures,
    userAgeGroup,
    activeAdventureId,
    activeSkillId,
    setActiveAdventureId,
    setActiveSkillId,
    openPrintSchedule,
    activeTheme,
    isGuideSeen,
    markGuideSeen,
  } = useApp();



  const isAdult = userAgeGroup === 'adult';

  // Subtab: 'schedules' (Daily Schedule with Calendar) | 'templates' (Pre-Built Routine Library) | 'adventures' | 'skills'
  const [activeSubTab, setActiveSubTab] = useState<'schedules' | 'templates' | 'adventures' | 'skills'>(() => {
    if (activeAdventureId) return 'adventures';
    if (activeSkillId) return 'skills';
    return 'schedules';
  });

  // Calendar selected date (defaults to today)
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date>(new Date());
  
  // Currently active selected routine ID (automatically selected according to current time of day)
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>(() => {
    const timeMatch = getCurrentTimeRoutine(routines, new Date());
    return timeMatch?.id || (routines[0]?.id ?? 'routine-morning');
  });

  // Automatically keep selected routine in sync with current time of day and selected calendar date
  React.useEffect(() => {
    const isToday = selectedCalendarDate.toDateString() === new Date().toDateString();
    const targetDate = isToday ? new Date() : selectedCalendarDate;
    const timeMatch = getCurrentTimeRoutine(routines, targetDate);
    if (timeMatch) {
      setSelectedRoutineId(timeMatch.id);
    }
  }, [selectedCalendarDate, routines]);

  // Listen for external routine selection (e.g. from reminder banner or deep links)
  React.useEffect(() => {
    const handleSelect = (e: any) => {
      if (e?.detail?.routineId) {
        setSelectedRoutineId(e.detail.routineId);
      }
    };
    window.addEventListener('beeyou_select_routine', handleSelect);
    try {
      const stored = sessionStorage.getItem('beeyou_selected_routine_id');
      if (stored) {
        setSelectedRoutineId(stored);
        sessionStorage.removeItem('beeyou_selected_routine_id');
      }
    } catch {}
    return () => window.removeEventListener('beeyou_select_routine', handleSelect);
  }, []);

  // Parent edit mode unlocked state
  const [isParentMode, setIsParentMode] = useState<boolean>(false);

  // Customizer modal state
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [customizingRoutine, setCustomizingRoutine] = useState<Partial<Routine> | null>(null);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showTabGuide, setShowTabGuide] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Quick 1-Tap Import from Pre-Built Templates Library
  const handleQuickImportTemplate = (template: RoutineTemplate) => {
    if (!isPremium) {
      triggerUpgrade('Pre-built 1-tap routine packs and unlimited visual schedules are a BeeYou Plus feature! Start your 15-day free trial.');
      return;
    }
    const newRoutine = addRoutine({
      title: template.title,
      category: template.category,
      emoji: template.emoji,
      time: template.time,
      assignedDays: template.assignedDays || [0, 1, 2, 3, 4, 5, 6],
      firstThen: template.firstThen ? {
        first: template.firstThen.first,
        firstEmoji: template.firstThen.firstEmoji,
        then: template.firstThen.then,
        thenEmoji: template.firstThen.thenEmoji,
        completedFirst: false,
        completedThen: false,
      } : undefined,
      steps: template.steps.map((st, i) => ({
        id: `st-${Date.now()}-${i}`,
        title: st.title,
        instruction: st.instruction,
        durationMin: st.durationMin,
        completed: false,
        emoji: st.emoji,
        sensoryNote: st.sensoryNote,
        communicationShortcutPhrases: st.communicationShortcutPhrases,
      })),
    });

    setSelectedRoutineId(newRoutine.id);
    playChime('complete');
    showToast(`${t('Imported')} "${template.title}" ${t('into your routines!')}`);
    setActiveSubTab('schedules');
  };

  // Customize a template before saving
  const handleCustomizeTemplate = (template: RoutineTemplate) => {
    if (!isPremium) {
      triggerUpgrade('Pre-built 1-tap routine packs and unlimited visual schedules are a BeeYou Plus feature! Start your 15-day free trial.');
      return;
    }
    setCustomizingRoutine({
      title: template.title,
      category: template.category,
      emoji: template.emoji,
      time: template.time,
      assignedDays: template.assignedDays || [0, 1, 2, 3, 4, 5, 6],
      firstThen: template.firstThen ? {
        first: template.firstThen.first,
        firstEmoji: template.firstThen.firstEmoji,
        then: template.firstThen.then,
        thenEmoji: template.firstThen.thenEmoji,
        completedFirst: false,
        completedThen: false,
      } : undefined,
      steps: template.steps.map((st, i) => ({
        id: `st-${Date.now()}-${i}`,
        title: st.title,
        instruction: st.instruction,
        durationMin: st.durationMin,
        completed: false,
        emoji: st.emoji,
        sensoryNote: st.sensoryNote,
      })),
    });
    setCustomizerOpen(true);
    playChime('tap');
  };

  // Save routine from Customizer modal (either add new or update existing)
  const handleSaveCustomizedRoutine = (routineData: Omit<Routine, 'id'>, existingId?: string) => {
    if (existingId) {
      updateRoutine({
        ...routineData,
        id: existingId,
      });
      setSelectedRoutineId(existingId);
      showToast(`${t('Updated')} "${routineData.title}"!`);
    } else {
      if (!isPremium && routines.length >= 1) {
        triggerUpgrade('BeeYou Basic includes 1 free daily active routine. Upgrade to BeeYou Plus to unlock our library of pre-built 1-tap routine packs and unlimited routines!');
        return;
      }
      const created = addRoutine(routineData);
      setSelectedRoutineId(created.id);
      showToast(`${t('Created')} "${routineData.title}"!`);
    }
    setCustomizerOpen(false);
    playChime('complete');
    setActiveSubTab('schedules');
  };

  // Update routine assigned days from calendar
  const handleUpdateRoutineDays = (routineId: string, days: number[]) => {
    const existing = routines.find((r) => r.id === routineId);
    if (!existing) return;
    updateRoutine({
      ...existing,
      assignedDays: days,
    });
  };

  return (
    <div className="flex flex-col flex-1 max-w-4xl mx-auto w-full px-2 sm:px-4 py-2 pb-[max(9rem,calc(env(safe-area-inset-bottom,0px)+8.5rem))] space-y-3.5">
      
      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white font-black text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-amber-400 animate-in fade-in slide-in-from-top-4">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. TOP ISLAND BANNER (Image 2 Match) */}
      <div className="bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-amber-900/50 rounded-3xl p-3 flex items-center justify-between shadow-2xs relative overflow-hidden">
        <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 overflow-hidden z-10">
          <div className="w-12 h-12 rounded-2xl bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200/90 dark:border-amber-800/60 flex items-center justify-center shrink-0 shadow-2xs">
            <CalendarDays className="w-6 h-6 text-amber-900 dark:text-amber-300 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-sm sm:text-lg font-black text-stone-900 dark:text-stone-100 leading-tight">
              {t('Schedules & Calendar')}
            </h1>
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 mt-0.5 leading-snug">
              {t('Routines • Plans • Templates')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 z-10 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowScheduleSetupModal(true);
              playChime('tap');
            }}
            className="px-3 py-2 rounded-2xl bg-[#F5B865] hover:bg-[#EEAC53] text-[#4A2F0F] font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-2xs cursor-pointer active:scale-95 transition-all border border-[#E2A44E]"
            title={t('Customize schedule choices and how to add schedules')}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">{t('Customize Schedule')}</span>
            <span className="sm:hidden">{t('Setup')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowTabGuide(true);
              playChime('tap');
            }}
            className="p-2 sm:px-2.5 rounded-2xl bg-[#FAF7EE] hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#4A2F0F] dark:text-amber-200 font-bold text-xs flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition-all border border-[#E2A44E]/60 dark:border-slate-700 min-h-[38px]"
            title={t('Schedule Guide')}
            aria-label={t('Schedule Guide')}
          >
            <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4A2F0F] dark:text-amber-300 stroke-[2.2]" />
            <span className="hidden sm:inline">{t('Guide')}</span>
          </button>
        </div>

        <div className="w-14 h-14 opacity-10 pointer-events-none absolute right-24 sm:right-28 -bottom-1 hidden xs:block">
          <BeeMascotSticker className="w-full h-full object-contain" />
        </div>
      </div>

      {/* 2. SEGMENTED TABS ROW (Schedules / Packs / Adventures / Skills) */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveSubTab('schedules');
            setActiveAdventureId(null);
            setActiveSkillId(null);
            playChime('tap');
          }}
          className={`min-w-0 py-2 px-1 sm:px-2 rounded-2xl font-black text-[9.5px] xs:text-[10.5px] sm:text-xs md:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer border overflow-hidden min-h-[38px] ${
            activeSubTab === 'schedules'
              ? 'bg-[#E3F2CE] dark:bg-emerald-950/60 text-stone-900 dark:text-stone-100 border-lime-300 dark:border-emerald-700/60 shadow-xs'
              : 'bg-[#FFFDF7] dark:bg-slate-900 text-stone-700 dark:text-stone-300 border-amber-200/70 dark:border-slate-800 hover:border-amber-300'
          }`}
        >
          <CalendarIcon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${activeSubTab === 'schedules' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-500'}`} />
          <span className="truncate">{t('Schedules')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubTab('templates');
            setActiveAdventureId(null);
            setActiveSkillId(null);
            playChime('tap');
          }}
          className={`min-w-0 py-2 px-1 sm:px-2 rounded-2xl font-black text-[9.5px] xs:text-[10.5px] sm:text-xs md:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer border overflow-hidden min-h-[38px] ${
            activeSubTab === 'templates'
              ? 'bg-[#E3F2CE] dark:bg-emerald-950/60 text-stone-900 dark:text-stone-100 border-lime-300 dark:border-emerald-700/60 shadow-xs'
              : 'bg-[#FFFDF7] dark:bg-slate-900 text-stone-700 dark:text-stone-300 border-amber-200/70 dark:border-slate-800 hover:border-amber-300'
          }`}
        >
          <BookOpen className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${activeSubTab === 'templates' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-500'}`} />
          <span className="truncate">{t('Packs')}</span>
          {!isPremium && <Crown className="w-3 h-3 fill-amber-500 text-amber-600 shrink-0" />}
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubTab('adventures');
            setActiveSkillId(null);
            playChime('tap');
          }}
          className={`min-w-0 py-2 px-1 sm:px-2 rounded-2xl font-black text-[9.5px] xs:text-[10.5px] sm:text-xs md:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer border overflow-hidden min-h-[38px] ${
            activeSubTab === 'adventures'
              ? 'bg-[#E3F2CE] dark:bg-emerald-950/60 text-stone-900 dark:text-stone-100 border-lime-300 dark:border-emerald-700/60 shadow-xs'
              : 'bg-[#FFFDF7] dark:bg-slate-900 text-stone-700 dark:text-stone-300 border-amber-200/70 dark:border-slate-800 hover:border-amber-300'
          }`}
        >
          <Compass className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${activeSubTab === 'adventures' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-500'}`} />
          <span className="truncate">{t('Adventures')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubTab('skills');
            setActiveAdventureId(null);
            playChime('tap');
          }}
          className={`min-w-0 py-2 px-1 sm:px-2 rounded-2xl font-black text-[9.5px] xs:text-[10.5px] sm:text-xs md:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer border overflow-hidden min-h-[38px] ${
            activeSubTab === 'skills'
              ? 'bg-[#E3F2CE] dark:bg-emerald-950/60 text-stone-900 dark:text-stone-100 border-lime-300 dark:border-emerald-700/60 shadow-xs'
              : 'bg-[#FFFDF7] dark:bg-slate-900 text-stone-700 dark:text-stone-300 border-amber-200/70 dark:border-slate-800 hover:border-amber-300'
          }`}
        >
          <Layers className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${activeSubTab === 'skills' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-500'}`} />
          <span className="truncate">{t('Skills')}</span>
        </button>
      </div>

      {/* 3. QUICK ACTION PILLS (Image 2 Match: Plans / Timer / Focus / Print) */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => {
            setShowPlansChangedModal(true);
            playChime('tap');
          }}
          className="min-w-0 min-h-[46px] sm:min-h-[50px] overflow-hidden bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-slate-800 hover:border-amber-400 rounded-2xl py-1.5 sm:py-2 px-1 sm:px-1.5 flex flex-col items-center justify-center gap-0.5 sm:gap-1 shadow-2xs active:scale-95 transition-all cursor-pointer"
        >
          <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="text-[10px] min-[360px]:text-[11px] sm:text-xs font-black tracking-tight leading-none text-center max-w-full truncate px-0.5 text-stone-900 dark:text-stone-100">{t('Plans')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowPieTimerModal(true);
            playChime('tap');
          }}
          className="min-w-0 min-h-[46px] sm:min-h-[50px] overflow-hidden bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-slate-800 hover:border-amber-400 rounded-2xl py-1.5 sm:py-2 px-1 sm:px-1.5 flex flex-col items-center justify-center gap-0.5 sm:gap-1 shadow-2xs active:scale-95 transition-all cursor-pointer"
        >
          <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 dark:text-amber-400 shrink-0" />
          <span className="text-[10px] min-[360px]:text-[11px] sm:text-xs font-black tracking-tight leading-none text-center max-w-full truncate px-0.5 text-stone-900 dark:text-stone-100">{t('Timer')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowMorningBrief(true);
            playChime('tap');
          }}
          className="min-w-0 min-h-[46px] sm:min-h-[50px] overflow-hidden bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-slate-800 hover:border-amber-400 rounded-2xl py-1.5 sm:py-2 px-1 sm:px-1.5 flex flex-col items-center justify-center gap-0.5 sm:gap-1 shadow-2xs active:scale-95 transition-all cursor-pointer"
        >
          <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="text-[10px] min-[360px]:text-[11px] sm:text-xs font-black tracking-tight leading-none text-center max-w-full truncate px-0.5 text-stone-900 dark:text-stone-100">{t('Focus')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isPremium) {
              triggerUpgrade('Printing visual schedules, PECS flashcards, and First-Then boards is a BeeYou Plus feature! Start your 15-day free trial.');
              return;
            }
            openPrintSchedule({ mode: 'checklist', routineId: selectedRoutineId });
            playChime('tap');
          }}
          className="min-w-0 min-h-[46px] sm:min-h-[50px] overflow-hidden bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-200/90 dark:border-slate-800 hover:border-amber-400 rounded-2xl py-1.5 sm:py-2 px-1 sm:px-1.5 flex flex-col items-center justify-center gap-0.5 sm:gap-1 shadow-2xs active:scale-95 transition-all cursor-pointer relative"
        >
          <Printer className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 dark:text-amber-400 shrink-0" />
          <span className="text-[10px] min-[360px]:text-[11px] sm:text-xs font-black tracking-tight leading-none text-center max-w-full truncate px-0.5 text-stone-900 dark:text-stone-100 flex items-center justify-center gap-0.5">
            <span className="truncate">{t('Print')}</span>
            {!isPremium && <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-600 shrink-0" />}
          </span>
        </button>
      </div>

      {/* Subtab Content Area */}
      <div className="flex-1 space-y-4">
        {activeSubTab === 'schedules' && (
          <div className="space-y-4">
            {/* 1. CALENDAR ON TOP OF ROUTINE SCHEDULE */}
            <RoutineCalendarStrip
              selectedDate={selectedCalendarDate}
              onSelectDate={(date) => setSelectedCalendarDate(date)}
              routines={routines}
              onOpenTemplatesLibrary={() => setActiveSubTab('templates')}
              onOpenCustomizer={(initial) => {
                if (!isPremium && (!initial ? routines.length >= 1 : !routines.slice(0, 1).some(r => r.id === initial.id))) {
                  triggerUpgrade('BeeYou Basic includes 1 free daily active routine. Upgrade to BeeYou Plus to unlock our library of pre-built 1-tap routine packs and unlimited routines!');
                  return;
                }
                setCustomizingRoutine(initial || null);
                setCustomizerOpen(true);
              }}
              onUpdateRoutineDays={handleUpdateRoutineDays}
              isParentMode={isParentMode}
              setIsParentMode={setIsParentMode}
              isAdult={isAdult}
            />

            {/* 2. ACTIVE SCHEDULE & STEPS VIEW */}
            <MyDayView
              selectedCalendarDate={selectedCalendarDate}
              selectedRoutineId={selectedRoutineId}
              onSelectRoutineId={setSelectedRoutineId}
              onOpenTemplatesLibrary={() => setActiveSubTab('templates')}
              onOpenCustomizer={(initial) => {
                if (!isPremium && (!initial ? routines.length >= 1 : !routines.slice(0, 1).some(r => r.id === initial.id))) {
                  triggerUpgrade('BeeYou Basic includes 1 free daily active routine. Upgrade to BeeYou Plus to unlock our library of pre-built 1-tap routine packs and unlimited routines!');
                  return;
                }
                setCustomizingRoutine(initial || null);
                setCustomizerOpen(true);
              }}
            />
          </div>
        )}

        {/* PRE-BUILT ROUTINE TEMPLATES LIBRARY */}
        {activeSubTab === 'templates' && (
          <div className="space-y-4 animate-in fade-in">
            <div className={`flex items-center justify-between ${activeTheme?.palette?.primaryLight || 'bg-amber-50/70'} border ${activeTheme?.palette?.primaryBorder || 'border-amber-200'} p-3 sm:p-4 rounded-2xl`}>
              <div>
                <h3 className={`font-black ${activeTheme?.palette?.textAccent || 'text-amber-950'} text-sm sm:text-base flex items-center gap-1.5`}>
                  {activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle' ? (
                    <TurtleArchedBridgeSticker className="w-5 h-5 object-contain inline-block" />
                  ) : activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino' ? (
                    <DinoRexSticker className="w-5 h-5 object-contain inline-block" />
                  ) : activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog' ? (
                    <FrogMascotSticker className="w-5 h-5 object-contain inline-block" />
                  ) : (
                    <BookOpen className="w-4 h-4 opacity-80" />
                  )}
                  <span>
                    {activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle'
                      ? 'Wise Turtle Sanctuary Routine Library'
                      : activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino'
                      ? 'Dino Kingdom Routine Library'
                      : activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog'
                      ? 'Ribbit Pond Routine Library'
                      : t('Pre-Built Routine Templates Library')}
                  </span>
                </h3>
                <p className={`text-xs ${activeTheme?.palette?.textAccent ? 'opacity-80' : 'text-amber-900/80'} font-medium mt-0.5`}>
                  {activeTheme?.category === 'turtle' || activeTheme?.id === 'theme-turtle'
                    ? 'Click "1-Tap Import" to add calm sanctuary flows directly to your schedule, or "Customize" to adjust steps.'
                    : activeTheme?.category === 'dinosaur' || activeTheme?.id === 'theme-dino'
                    ? 'Click "1-Tap Import" to add prehistoric expedition routines to your schedule, or "Customize" to adjust steps.'
                    : activeTheme?.category === 'frog' || activeTheme?.id === 'theme-frog'
                    ? 'Click "1-Tap Import" to add fresh lily pad flows directly to your schedule, or "Customize" to adjust steps.'
                    : t('Click "1-Tap Import" to add any routine directly to your schedule, or "Customize" to tailor steps.')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveSubTab('schedules');
                  playChime('tap');
                }}
                className={`px-3 py-1.5 rounded-xl bg-white hover:bg-black/5 ${activeTheme?.palette?.textAccent || 'text-amber-950'} border ${activeTheme?.palette?.primaryBorder || 'border-amber-300'} font-black text-xs transition-all cursor-pointer shadow-2xs`}
              >
                ← {t('Back to Schedule')}
              </button>
            </div>

            <Suspense fallback={<div className="p-8 text-center text-warm-stone animate-pulse">Loading...</div>}>
              <RoutineTemplatesLibrary
                onQuickImport={handleQuickImportTemplate}
                onCustomizeTemplate={handleCustomizeTemplate}
                existingRoutineTitles={routines.map((r) => r.title)}
              />
            </Suspense>
          </div>
        )}

        {activeSubTab === 'adventures' && (
          <Suspense fallback={<div className="p-8 text-center text-warm-stone animate-pulse">Loading...</div>}>
            <AdventuresView />
          </Suspense>
        )}
        {activeSubTab === 'skills' && (
          <Suspense fallback={<div className="p-8 text-center text-warm-stone animate-pulse">Loading...</div>}>
            <SkillsView />
          </Suspense>
        )}
      </div>

      {/* Routine Customizer Modal */}
      {customizerOpen && (
        <Suspense fallback={null}>
          <RoutineCustomizerModal
            isOpen={customizerOpen}
            onClose={() => setCustomizerOpen(false)}
            initialRoutine={customizingRoutine}
            onSave={handleSaveCustomizedRoutine}
          />
        </Suspense>
      )}

      {/* Guide on how to add/customize schedules & routines */}
      <TabWidgetGuideModal
        isOpen={showTabGuide}
        onClose={() => {
          setShowTabGuide(false);
          markGuideSeen('schedule');
        }}
        tabType="schedule"
        onOpenCustomizer={() => {
          setShowTabGuide(false);
          markGuideSeen('schedule');
          setShowScheduleSetupModal(true);
        }}
      />
    </div>
  );
};
