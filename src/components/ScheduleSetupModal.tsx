import React, { useState } from 'react';
import { 
  X, 
  Check, 
  RotateCcw, 
  Calendar, 
  BookOpen, 
  Plus, 
  Compass, 
  Clock, 
  SlidersHorizontal,
  Play,
  ListPlus,
  ArrowRight
} from 'lucide-react';
import { playChime } from '../utils/audio';
import { Routine } from '../types';
import { DEFAULT_ROUTINES } from '../data/defaultData';
import { RoutineStickerIcon, BeeMascotSticker, ScheduleCalendarSticker } from './icons/JournalStickers';
import { t } from '../services/translator';
import { RoutineAnimatedWalkthrough } from './RoutineAnimatedWalkthrough';

export interface ScheduleSetupOption {
  id: string;
  title: string;
  category: 'morning' | 'school' | 'after-school' | 'evening' | 'bedtime' | 'special';
  emoji: string;
  time: string;
  assignedDays: number[];
  daysLabel: string;
  description: string;
  stepsCount: number;
  routineData: Routine;
}

// Built-in starter routines for the schedule setup picker
export const STARTER_SCHEDULE_ROUTINES: ScheduleSetupOption[] = [
  {
    id: 'routine-morning',
    title: 'My Morning Routine',
    category: 'morning',
    emoji: '🌅',
    time: '7:30 AM',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    daysLabel: 'Daily',
    description: 'Gentle wake-up, bathroom, clothes, brush teeth, breakfast & backpack',
    stepsCount: 7,
    routineData: DEFAULT_ROUTINES.find((r) => r.id === 'routine-morning') || DEFAULT_ROUTINES[0],
  },
  {
    id: 'routine-school-prep',
    title: 'Getting Ready for School',
    category: 'morning',
    emoji: '🎒',
    time: '7:00 AM – 8:00 AM',
    assignedDays: [1, 2, 3, 4, 5],
    daysLabel: 'Mon – Fri',
    description: 'Shower, school clothes, breakfast, backpack check & ride to school',
    stepsCount: 7,
    routineData: DEFAULT_ROUTINES.find((r) => r.id === 'routine-school-prep') || DEFAULT_ROUTINES[0],
  },
  {
    id: 'routine-school-kid',
    title: 'School Day Schedule',
    category: 'school',
    emoji: '🏫',
    time: '8:30 AM – 2:30 PM',
    assignedDays: [1, 2, 3, 4, 5],
    daysLabel: 'Mon – Fri',
    description: 'Cubby arrival, morning circle, reading centers, snack & recess, math, lunch',
    stepsCount: 7,
    routineData: DEFAULT_ROUTINES.find((r) => r.id === 'routine-school-kid') || DEFAULT_ROUTINES[1],
  },
  {
    id: 'routine-home-evening',
    title: 'Home to Bedtime',
    category: 'after-school',
    emoji: '🏡',
    time: '3:30 PM – 8:30 PM',
    assignedDays: [1, 2, 3, 4, 5],
    daysLabel: 'Mon – Fri',
    description: 'Shoes off, snack & decompress, homework sprint, family dinner, free play',
    stepsCount: 7,
    routineData: DEFAULT_ROUTINES.find((r) => r.id === 'routine-home-evening') || DEFAULT_ROUTINES[3],
  },
  {
    id: 'routine-bedtime',
    title: 'Bedtime Routine',
    category: 'bedtime',
    emoji: '🌙',
    time: '8:00 PM',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    daysLabel: 'Daily',
    description: 'Warm bath, cozy pajamas, brush teeth, bedtime story, lights out & rest',
    stepsCount: 6,
    routineData: DEFAULT_ROUTINES.find((r) => r.id === 'routine-bedtime') || DEFAULT_ROUTINES[4],
  },
  {
    id: 'routine-hygiene',
    title: 'Daily Hygiene & Clean Up',
    category: 'morning',
    emoji: '🪥',
    time: 'Anytime',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    daysLabel: 'Daily',
    description: 'Wash face with warm water, brush teeth 2 min, comb hair, lotion & sunscreen',
    stepsCount: 4,
    routineData: {
      id: 'routine-hygiene',
      title: 'Daily Hygiene & Clean Up',
      category: 'morning',
      emoji: '🪥',
      time: 'Anytime',
      assignedDays: [0, 1, 2, 3, 4, 5, 6],
      steps: [
        { id: 'hyg-1', title: 'Wash face with warm water', instruction: 'Gentle warm water, soft cloth, pat face dry', durationMin: 3, completed: false, emoji: '🧼' },
        { id: 'hyg-2', title: 'Brush teeth for 2 minutes', instruction: 'Brush front, back, chewing surfaces, rinse clean', durationMin: 2, completed: false, emoji: '🪥' },
        { id: 'hyg-3', title: 'Brush or comb hair', instruction: 'Gentle strokes, check hair in mirror with a smile', durationMin: 3, completed: false, emoji: '🪮' },
        { id: 'hyg-4', title: 'Clean hands & fresh start', instruction: 'Apply soothing lotion or sunscreen if heading outside', durationMin: 2, completed: false, emoji: '🧴' },
      ],
    },
  },
  {
    id: 'routine-meals',
    title: 'Meal & Nourishment Time',
    category: 'school',
    emoji: '🥞',
    time: '12:00 PM',
    assignedDays: [0, 1, 2, 3, 4, 5, 6],
    daysLabel: 'Daily',
    description: 'Wash hands with soap, sit calmly, enjoy meal & water, clear plate',
    stepsCount: 4,
    routineData: {
      id: 'routine-meals',
      title: 'Meal & Nourishment Time',
      category: 'school',
      emoji: '🥞',
      time: '12:00 PM',
      assignedDays: [0, 1, 2, 3, 4, 5, 6],
      steps: [
        { id: 'meal-1', title: 'Wash hands with warm water & soap', instruction: 'Rub bubbles front and back, rinse and dry hands', durationMin: 2, completed: false, emoji: '🧼' },
        { id: 'meal-2', title: 'Sit at table & take 2 calm breaths', instruction: 'Sit comfortably, smell the food, breathe calmly', durationMin: 2, completed: false, emoji: '🪑' },
        { id: 'meal-3', title: 'Enjoy nourishing meal & drink water', instruction: 'Eat at your own comfortable pace, sip cool water', durationMin: 20, completed: false, emoji: '🥪' },
        { id: 'meal-4', title: 'Clear plate & wipe spot', instruction: 'Take dish to sink, wipe table with damp cloth', durationMin: 3, completed: false, emoji: '🧽' },
      ],
    },
  },
];

interface ScheduleSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoutines: Routine[];
  onSave: (selectedRoutines: Routine[]) => void;
  onOpenCustomizer?: () => void;
  onOpenTemplatesLibrary?: () => void;
}

export const ScheduleSetupModal: React.FC<ScheduleSetupModalProps> = ({
  isOpen,
  onClose,
  currentRoutines,
  onSave,
  onOpenCustomizer,
  onOpenTemplatesLibrary,
}) => {
  // Mode: 'walkthrough' (Watch & Learn how to create a routine) | 'choices' (Toggle pre-made routines)
  const [activeTab, setActiveTab] = useState<'walkthrough' | 'choices'>('walkthrough');

  // Track enabled routines by ID
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    if (currentRoutines && currentRoutines.length > 0) {
      return new Set(currentRoutines.map((r) => r.id));
    }
    // Clean initial start: empty
    return new Set<string>();
  });

  if (!isOpen) return null;

  const toggleRoutine = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    playChime('tap');
  };

  const handleTurnAllOn = () => {
    setSelectedIds(new Set(STARTER_SCHEDULE_ROUTINES.map((r) => r.id)));
    playChime('star');
  };

  const handleTurnAllOff = () => {
    setSelectedIds(new Set());
    playChime('clear');
  };

  const handleRecommended = () => {
    // Standard school day trio: Morning, School, Bedtime
    setSelectedIds(new Set(['routine-morning', 'routine-school-kid', 'routine-bedtime']));
    playChime('tap');
  };

  const handleSave = () => {
    try {
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    } catch {}

    const selectedRoutines: Routine[] = STARTER_SCHEDULE_ROUTINES
      .filter((opt) => selectedIds.has(opt.id))
      .map((opt) => ({
        ...opt.routineData,
        assignedDays: opt.assignedDays,
      }));

    onSave(selectedRoutines);
    playChime('complete');
    onClose();
  };

  const handleClose = () => {
    try {
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    } catch {}
    onClose();
  };

  const handleStartCreating = () => {
    try {
      localStorage.setItem('beeyou_schedule_setup_completed', 'true');
    } catch {}
    onClose();
    if (onOpenCustomizer) {
      onOpenCustomizer();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[160] bg-black/40 backdrop-blur-xs flex items-center justify-center px-2.5 sm:px-5 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="bg-[#FAF7F2] dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-1.5rem)] flex flex-col shadow-2xl overflow-hidden border-2 border-[#E0D8CB] dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-5 py-3 sm:py-4 bg-[#FCF9F2] dark:bg-slate-900 border-b-2 border-[#E0D8CB] dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="w-10 h-10 sm:w-11 sm:h-11 bg-amber-100/80 dark:bg-amber-950/60 rounded-2xl border border-amber-200/90 dark:border-amber-800/60 shadow-[inset_0_1px_3px_rgba(0,0,0,0.06)] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-amber-900 dark:text-amber-300 stroke-[2.2]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-black text-[#2D241E] dark:text-stone-100 leading-tight">
                {t('How to Create Your Daily Schedule')}
              </h2>
              <p className="text-[11px] sm:text-xs text-[#7A6C60] dark:text-stone-400 font-medium leading-snug mt-0.5">
                {t('Learn how to build your own custom routines, or pick from ready-made choices.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-compact="true"
            onClick={handleClose}
            className="p-2 rounded-xl bg-[#FCF9F2] dark:bg-slate-800 hover:bg-white text-[#6B5E52] dark:text-stone-300 hover:text-[#2D241E] transition-all cursor-pointer border border-[#E0D8CB] dark:border-slate-700 shadow-2xs shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Mode Segmented Bar: Walkthrough vs Starter Choices */}
        <div className="px-3.5 sm:px-5 py-2 bg-[#EFE9DF] dark:bg-slate-800/60 border-b border-[#E0D8CB] dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs shrink-0">
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#E2D8C6] dark:bg-slate-900/60 border border-[#D5C9B3] dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setActiveTab('walkthrough');
                playChime('tap');
              }}
              className={`px-3 py-1.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'walkthrough'
                  ? 'bg-amber-400 text-amber-950 shadow-xs'
                  : 'text-stone-700 dark:text-stone-300 hover:text-stone-900'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t('Watch 15s Walkthrough')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('choices');
                playChime('tap');
              }}
              className={`px-3 py-1.5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'choices'
                  ? 'bg-amber-400 text-amber-950 shadow-xs'
                  : 'text-stone-700 dark:text-stone-300 hover:text-stone-900'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t('Starter Choices')} ({selectedIds.size})</span>
            </button>
          </div>

          {activeTab === 'choices' && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                data-compact="true"
                onClick={handleTurnAllOff}
                className="px-2.5 sm:px-3 min-h-[30px] rounded-xl bg-[#FCF9F2] dark:bg-slate-800 border border-[#E0D8CB] dark:border-slate-700 hover:bg-white text-[#7A6C60] dark:text-stone-300 font-black transition-all cursor-pointer shadow-2xs"
                title="Turn all routines off for an empty schedule"
              >
                {t('Turn All OFF')}
              </button>
              <button
                type="button"
                data-compact="true"
                onClick={handleRecommended}
                className="px-2.5 sm:px-3 min-h-[30px] rounded-xl bg-[#FCF9F2] dark:bg-slate-800 border border-[#E0D8CB] dark:border-slate-700 hover:bg-white text-[#7A6C60] dark:text-stone-300 font-black transition-all cursor-pointer shadow-2xs"
                title="Morning, School, and Bedtime routines"
              >
                {t('Recommended')}
              </button>
              <button
                type="button"
                data-compact="true"
                onClick={handleTurnAllOn}
                className="px-2.5 sm:px-3 min-h-[30px] rounded-xl bg-[#FCF9F2] dark:bg-slate-800 border border-[#E0D8CB] dark:border-slate-700 hover:bg-white text-[#7A6C60] dark:text-stone-300 font-black transition-all cursor-pointer shadow-2xs"
                title="Turn all routines ON"
              >
                {t('Turn All ON')}
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="p-3 sm:p-5 overflow-y-auto flex-1 space-y-4">
          
          {/* TAB 1: Animated Interactive Walkthrough */}
          {activeTab === 'walkthrough' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Native In-App Animated Video Simulation */}
              <RoutineAnimatedWalkthrough
                onStartCreating={handleStartCreating}
                onExploreTemplates={() => setActiveTab('choices')}
              />

              {/* 3 Step Breakdown Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
                <div className="bg-white dark:bg-slate-900 border border-[#E0D8CB] dark:border-slate-800 p-3 rounded-2xl flex flex-col justify-between shadow-2xs">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-black text-[11px] flex items-center justify-center">1</span>
                      <span className="font-black text-xs text-stone-900 dark:text-stone-100">{t('Tap ＋ New Routine')}</span>
                    </div>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-snug font-medium">
                      {t('Click "+ New" in the top bar to create a personalized routine from scratch.')}
                    </p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-[#E0D8CB] dark:border-slate-800 p-3 rounded-2xl flex flex-col justify-between shadow-2xs">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 font-black text-[11px] flex items-center justify-center">2</span>
                      <span className="font-black text-xs text-stone-900 dark:text-stone-100">{t('Name & Add Steps')}</span>
                    </div>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-snug font-medium">
                      {t('Pick a fun icon, title, and add simple visual steps with optional timers.')}
                    </p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-[#E0D8CB] dark:border-slate-800 p-3 rounded-2xl flex flex-col justify-between shadow-2xs">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="w-5 h-5 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-900 dark:text-sky-300 font-black text-[11px] flex items-center justify-center">3</span>
                      <span className="font-black text-xs text-stone-900 dark:text-stone-100">{t('Set Time & Days')}</span>
                    </div>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-snug font-medium">
                      {t('Choose reminder times and days (e.g. 7:30 AM Mon–Fri). Save and enjoy!')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Direct Alternative Link */}
              <div className="p-3 rounded-2xl bg-stone-100 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700/80 flex items-center justify-between gap-3 text-xs">
                <span className="font-bold text-stone-600 dark:text-stone-300">
                  {t('Prefer to pick from pre-built routines instead?')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('choices');
                    playChime('tap');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 hover:bg-stone-50 border border-stone-300 dark:border-slate-600 text-stone-800 dark:text-stone-100 font-black cursor-pointer shadow-2xs transition-all active:scale-95"
                >
                  <span>{t('Browse Starter Routines')}</span> &rsaquo;
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: List of Starter Routine Choices with tactile ON / OFF switches */}
          {activeTab === 'choices' && (
            <div className="space-y-2.5 animate-in fade-in duration-200">
              {STARTER_SCHEDULE_ROUTINES.map((option) => {
                const isEnabled = selectedIds.has(option.id);
                return (
                  <div
                    key={option.id}
                    onClick={() => toggleRoutine(option.id)}
                    className={`p-3 sm:p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none ${
                      isEnabled
                        ? 'bg-[#FCF9F2] dark:bg-slate-800/90 border-[#E0D8CB] dark:border-slate-700 shadow-[0_3px_8px_rgba(0,0,0,0.04),inset_0_1.5px_0.5px_rgba(255,255,255,0.9)]'
                        : 'bg-[#F5EFE6]/60 dark:bg-slate-900/40 border-[#E8DFC2] dark:border-slate-800 opacity-75 hover:opacity-90'
                    }`}
                  >
                    {/* Left: Sticker Icon & Details */}
                    <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                      <div
                        className={`w-11 h-11 p-1.5 rounded-2xl shrink-0 flex items-center justify-center border transition-colors ${
                          isEnabled
                            ? 'bg-amber-100/90 dark:bg-amber-950/80 border-amber-300 dark:border-amber-700'
                            : 'bg-[#EAE2D5] dark:bg-slate-800 border-[#D8CEBA] dark:border-slate-700'
                        }`}
                      >
                        <RoutineStickerIcon emoji={option.emoji} title={option.title} className="w-8 h-8 object-contain drop-shadow-2xs" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-black text-sm sm:text-base text-[#2D241E] dark:text-stone-100 leading-snug">
                            {t(option.title)}
                          </h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            {option.time} • {option.daysLabel}
                          </span>
                          <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400">
                            {option.stepsCount} {t('steps')}
                          </span>
                        </div>
                        <p className="text-xs text-[#7A6C60] dark:text-stone-400 font-semibold leading-snug mt-0.5">
                          {t(option.description)}
                        </p>
                      </div>
                    </div>

                    {/* Right: Tactile ON / OFF Toggle Switch Button */}
                    <div className="flex items-center justify-end shrink-0 pt-2 sm:pt-0 border-t border-[#E8DFC2]/70 dark:border-slate-800 sm:border-t-0">
                      <button
                        type="button"
                        data-compact="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRoutine(option.id);
                        }}
                        className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl font-black text-xs sm:text-sm cursor-pointer flex items-center gap-2 border-2 transition-all shadow-xs active:scale-95 ${
                          isEnabled
                            ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-emerald-200/50'
                            : 'bg-stone-200 dark:bg-slate-700 hover:bg-stone-300 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-slate-600'
                        }`}
                        aria-label={`${option.title} is currently ${isEnabled ? 'ON' : 'OFF'}. Tap to turn ${isEnabled ? 'OFF' : 'ON'}.`}
                      >
                        <span
                          className={`w-8 h-4.5 rounded-full flex items-center p-0.5 transition-colors ${
                            isEnabled ? 'bg-emerald-700 justify-end' : 'bg-stone-400 dark:bg-slate-800 justify-start'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs block" />
                        </span>
                        <span className="tracking-wide uppercase font-black text-xs sm:text-sm min-w-[28px] text-center">
                          {isEnabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 bg-[#FCF9F2] dark:bg-slate-900 border-t-2 border-[#E0D8CB] dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          {activeTab === 'walkthrough' ? (
            <>
              <p className="text-xs text-[#7A6C60] dark:text-stone-400 font-medium hidden sm:block">
                {t('Create as many custom routines and steps as you like.')}
              </p>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-bold text-xs sm:text-sm transition-all cursor-pointer border border-stone-200 dark:border-slate-700 active:scale-95"
                >
                  {t('Skip for Now')}
                </button>
                <button
                  type="button"
                  onClick={handleStartCreating}
                  className="flex-1 sm:flex-initial px-6 py-2.5 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>{t('Build Custom Routine')}</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-[#7A6C60] dark:text-stone-400 font-medium hidden sm:block">
                {selectedIds.size === 0
                  ? t('Schedule will start clean and empty')
                  : `${selectedIds.size} ${t('routine')}${selectedIds.size === 1 ? '' : 's'} ${t('will appear on your schedule')}`}
              </p>
              <button
                type="button"
                onClick={handleSave}
                className="w-full sm:w-auto px-7 py-2.5 sm:py-3 rounded-2xl bg-[#F5B865] hover:bg-[#EDA548] text-[#4A2F0F] border-2 border-[#E2A44E] font-black text-sm sm:text-base shadow-[0_4px_14px_rgba(245,184,101,0.35),inset_0_1.5px_0.5px_rgba(255,255,255,0.8)] transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
              >
                <span>{t('Save My Schedule')}</span>
                <Check className="w-4 h-4 stroke-[3]" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
