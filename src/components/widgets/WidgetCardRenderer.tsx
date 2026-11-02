import React, { useState, useEffect } from 'react';
import {
  Volume2,
  Clock,
  ArrowRight,
  ShieldAlert,
  Music,
  Play,
  Check,
  Phone,
  Plus,
  BatteryCharging,
  Wind,
  Heart,
  CircleDot,
  RotateCcw,
  Pause,
  Bell,
  ExternalLink,
  Maximize2,
} from 'lucide-react';
import {
  FavHelpSosSticker,
  FavWaterSticker,
  FavQuietBreakSticker,
  ToiletSticker,
  ToothbrushSticker,
  FidgetBubblesSticker,
  IdCardSticker,
  FavMusicSticker,
  BreathingCloudSticker,
  SpoonSticker,
  FavSandwichSticker,
  FavLegoSticker,
  TeddyBearSticker,
  QuietTimeSticker,
  SneakersSticker,
  BackpackSticker,
  WashHandsSticker,
  MoodHappySticker,
  MoodCalmSticker,
  MoodUnsureSticker,
  MoodSleepySticker,
  CountdownTimerSticker,
  MorningToastSticker,
  AppleSticker,
  FavOutsideSticker,
  ReadingBookSticker,
  TabletIpadSticker,
  FavLoveHeartSticker,
  FavRestTiredSticker,
  FavStopSticker,
} from '../icons/JournalStickers';
import { WidgetConfig, WidgetSlotConfig } from '../../types/widgets';
import { playChime, speakText } from '../../utils/audio';
import { logCaregiverMoodCheckin, getChildName } from '../../services/caregiverDailyLog';
import { sendCaregiverAlert } from '../../services/caregiverSync';

interface WidgetCardRendererProps {
  widget: WidgetConfig;
  activeSlotIndex?: number;
  onSlotClick?: (slotIndex: number) => void;
  className?: string;
  interactive?: boolean;
  onNavigate?: (target: string) => void;
}


const ROUTINE_PRESET_STEPS = [
  { title: 'Brush Teeth', step: 'Step 1 of 4', mins: 3, icon: 'toothbrush' as const },
  { title: 'Wash Hands', step: 'Step 2 of 4', mins: 2, icon: 'wash_hands' as const },
  { title: 'Put on Shoes', step: 'Step 3 of 4', mins: 3, icon: 'sneakers' as const },
  { title: 'Pack Backpack', step: 'Step 4 of 4', mins: 2, icon: 'backpack' as const },
];

interface SlotHeaderProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  badge?: string;
  tone: 'amber' | 'emerald' | 'indigo' | 'rose' | 'teal' | 'sky';
  pulseDot?: boolean;
  deepLink?: {
    label: string;
    target: string;
    icon?: 'external' | 'maximize';
  };
  onDeepLink?: (target: string) => void;
}

const SlotHeader: React.FC<SlotHeaderProps> = ({
  icon: Icon,
  title,
  badge,
  tone,
  pulseDot,
  deepLink,
  onDeepLink,
}) => {
  const toneStyles = {
    amber: {
      pill: 'bg-amber-100/90 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border-amber-300/80 dark:border-amber-800/60',
      badge: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/50',
    },
    emerald: {
      pill: 'bg-emerald-100/90 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 border-emerald-300/80 dark:border-emerald-800/60',
      badge: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/50',
    },
    indigo: {
      pill: 'bg-indigo-100/90 dark:bg-indigo-950/70 text-indigo-900 dark:text-indigo-300 border-indigo-300/80 dark:border-indigo-800/60',
      badge: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/50',
    },
    rose: {
      pill: 'bg-rose-100/90 dark:bg-rose-950/70 text-rose-900 dark:text-rose-300 border-rose-300/80 dark:border-rose-800/60',
      badge: 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/50',
    },
    teal: {
      pill: 'bg-teal-100/90 dark:bg-teal-950/70 text-teal-900 dark:text-teal-300 border-teal-300/80 dark:border-teal-800/60',
      badge: 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border-teal-200/80 dark:border-teal-800/50',
    },
    sky: {
      pill: 'bg-sky-100/90 dark:bg-sky-950/70 text-sky-900 dark:text-sky-300 border-sky-300/80 dark:border-sky-800/60',
      badge: 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/50',
    },
  }[tone];

  return (
    <div className="w-full flex items-center justify-between gap-1.5 pb-2 border-b border-stone-200/70 dark:border-slate-700/60 shrink-0">
      <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 border whitespace-nowrap shrink-0 ${toneStyles.pill}`}>
        <Icon className="w-3 h-3 shrink-0" />
        <span className="truncate max-w-[90px] sm:max-w-none">{title}</span>
      </span>

      <div className="flex items-center gap-1 shrink-0">
        {deepLink && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onDeepLink) onDeepLink(deepLink.target);
            }}
            className={`px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-black border flex items-center gap-1 transition-all active:scale-95 cursor-pointer ${toneStyles.badge} hover:brightness-95`}
            title={`1-Tap Jump to ${deepLink.label}`}
          >
            <span>{deepLink.label}</span>
            {deepLink.icon === 'maximize' ? (
              <Maximize2 className="w-2.5 h-2.5 shrink-0" />
            ) : (
              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
            )}
          </button>
        )}

        {badge && (
          <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black border flex items-center gap-1 whitespace-nowrap shrink-0 ${toneStyles.badge}`}>
            {pulseDot && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />}
            <span>{badge}</span>
          </span>
        )}
      </div>
    </div>
  );
};

export const WidgetCardRenderer: React.FC<WidgetCardRendererProps> = ({
  widget,
  activeSlotIndex,
  onSlotClick,
  className = '',
  interactive = true,
  onNavigate,
}) => {
  const handleDeepLink = (target: string) => {
    if (!interactive) return;
    playChime('tap');
    if (onNavigate) onNavigate(target);
    window.dispatchEvent(new CustomEvent('beeyou_widget_deeplink', { detail: { target } }));
  };
  // Local state for interactive modules
  const [slotMoodLogs, setSlotMoodLogs] = useState<Record<number, { mood: string; text: string }>>({});
  const [slotFidgets, setSlotFidgets] = useState<Record<number, Set<number>>>({});
  const [slotTimers, setSlotTimers] = useState<Record<number, { running: boolean; secondsLeft: number; total: number }>>({});
  const [slotAlertSent, setSlotAlertSent] = useState<Record<number, boolean>>({});
  const [slotRoutineState, setSlotRoutineState] = useState<Record<number, { stepIndex: number; completed: boolean }>>({});
  const [slotFirstThenDone, setSlotFirstThenDone] = useState<Record<number, boolean>>({});

  // Timer interval for pie timers
  useEffect(() => {
    const hasRunningTimers = Object.values(slotTimers).some((t) => t.running && t.secondsLeft > 0);
    if (!hasRunningTimers) return;

    const interval = setInterval(() => {
      setSlotTimers((prev) => {
        const next = { ...prev };
        let changed = false;
        Object.entries(next).forEach(([key, timer]) => {
          const sIdx = Number(key);
          if (timer.running && timer.secondsLeft > 0) {
            changed = true;
            const newSec = timer.secondsLeft - 1;
            next[sIdx] = {
              ...timer,
              secondsLeft: newSec,
              running: newSec > 0,
            };
            if (newSec === 0) {
              playChime('celebration');
            }
          }
        });
        return changed ? next : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [slotTimers]);

  const handleAacTileClick = (e: React.MouseEvent, label: string) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');
    let spoken = label;
    const l = label.toLowerCase();
    if (l.includes('help')) spoken = 'I need help';
    else if (l.includes('water')) spoken = 'I want water';
    else if (l.includes('break')) spoken = 'I need a break';
    else if (l.includes('toilet') || l.includes('bathroom')) spoken = 'I need the restroom';
    else if (l.includes('snack') || l.includes('food')) spoken = 'I want a snack';
    else if (l.includes('play')) spoken = 'I want to play';
    else if (l.includes('comfort') || l.includes('hug')) spoken = 'I need a hug';
    else if (l.includes('quiet')) spoken = 'I need quiet time';
    else if (l.includes('happy')) spoken = 'I feel happy';
    else if (l.includes('calm')) spoken = 'I feel calm';
    else if (l.includes('anxious')) spoken = 'I feel anxious';
    else if (l.includes('tired')) spoken = 'I feel tired';
    else if (l.includes('outside')) spoken = 'I want to go outside';
    else if (l.includes('music')) spoken = 'I want to listen to music';
    else if (l.includes('tablet')) spoken = 'I want my tablet';
    else if (l.includes('book')) spoken = 'I want to read a book';
    else if (l.includes('walk')) spoken = 'I want to go for a walk';
    else if (l.includes('stop')) spoken = 'Please stop';
    else if (l.includes('more')) spoken = 'I want more';
    else if (l.includes('yes')) spoken = 'Yes';
    else if (l.includes('no')) spoken = 'No';
    speakText(spoken);
  };

  
  const handleAdvanceRoutine = (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('celebration');
    setSlotRoutineState((prev) => {
      const current = prev[slotIndex] || { stepIndex: 0, completed: false };
      if (current.stepIndex >= ROUTINE_PRESET_STEPS.length - 1) {
        return {
          ...prev,
          [slotIndex]: { stepIndex: 0, completed: true },
        };
      }
      return {
        ...prev,
        [slotIndex]: { stepIndex: current.stepIndex + 1, completed: false },
      };
    });
  };

  const handleResetRoutine = (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');
    setSlotRoutineState((prev) => ({
      ...prev,
      [slotIndex]: { stepIndex: 0, completed: false },
    }));
  };

  const handleToggleFirstDone = (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('celebration');
    setSlotFirstThenDone((prev) => ({
      ...prev,
      [slotIndex]: !prev[slotIndex],
    }));
  };

  const handleAdjustTimer = (e: React.MouseEvent, slotIndex: number, deltaSec: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');
    setSlotTimers((prev) => {
      const current = prev[slotIndex] || { running: false, secondsLeft: 600, total: 600 };
      const newSec = Math.max(60, Math.min(3600, current.secondsLeft + deltaSec));
      return {
        ...prev,
        [slotIndex]: {
          ...current,
          secondsLeft: newSec,
          total: Math.max(current.total, newSec),
        },
      };
    });
  };

  const handleResetTimer = (e: React.MouseEvent, slotIndex: number, defaultMinutes: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');
    setSlotTimers((prev) => ({
      ...prev,
      [slotIndex]: {
        running: false,
        secondsLeft: defaultMinutes * 60,
        total: defaultMinutes * 60,
      },
    }));
  };

  const handleActionClick = (e: React.MouseEvent, chime: 'celebration' | 'tap' = 'tap') => {
    e.stopPropagation();
    if (!interactive) return;
    playChime(chime);
  };

  const handleMoodSelect = (e: React.MouseEvent, slotIndex: number, mood: string) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('star');
    speakText(`Feeling ${mood}`);

    // Log directly to the caregiver and therapist daily file!
    const log = logCaregiverMoodCheckin(mood);
    setSlotMoodLogs((prev) => ({
      ...prev,
      [slotIndex]: { mood, text: log.formattedText },
    }));
  };

  const handleSendCaregiverAlert = async (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('celebration');
    speakText('Caregiver alert sent.');
    setSlotAlertSent((prev) => ({ ...prev, [slotIndex]: true }));

    try {
      await sendCaregiverAlert({
        childName: getChildName(),
        emotion: 'need_help',
        note: 'Emergency Safety ID SOS Alert triggered from widget',
      });
    } catch (err) {
      console.warn('Failed to dispatch caregiver alert:', err);
    }

    setTimeout(() => {
      setSlotAlertSent((prev) => ({ ...prev, [slotIndex]: false }));
    }, 3500);
  };

  const handleFidgetPop = (e: React.MouseEvent, slotIndex: number, bubbleIdx: number) => {
    e.stopPropagation();
    if (!interactive) return;

    setSlotFidgets((prev) => {
      const currentSet = new Set(prev[slotIndex] || []);
      if (currentSet.has(bubbleIdx)) {
        // Toggle pop sound on repress
        playChime('tap');
      } else {
        currentSet.add(bubbleIdx);
        playChime('tap');
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try { navigator.vibrate(15); } catch {}
        }
        if (currentSet.size === 4) {
          playChime('celebration');
        }
      }
      return {
        ...prev,
        [slotIndex]: currentSet,
      };
    });
  };

  const handleResetFidget = (e: React.MouseEvent, slotIndex: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');
    setSlotFidgets((prev) => ({
      ...prev,
      [slotIndex]: new Set(),
    }));
  };

  const handleToggleTimer = (e: React.MouseEvent, slotIndex: number, totalMinutes: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');

    setSlotTimers((prev) => {
      const current = prev[slotIndex] || {
        running: false,
        secondsLeft: totalMinutes * 60,
        total: totalMinutes * 60,
      };

      if (current.secondsLeft <= 0) {
        return {
          ...prev,
          [slotIndex]: {
            running: true,
            secondsLeft: totalMinutes * 60,
            total: totalMinutes * 60,
          },
        };
      }

      return {
        ...prev,
        [slotIndex]: {
          ...current,
          running: !current.running,
        },
      };
    });
  };

  const getAacSticker = (iconKey: string) => {
    switch (iconKey) {
      case 'water': return FavWaterSticker;
      case 'break': return FavQuietBreakSticker;
      case 'bathroom': return ToiletSticker;
      case 'snack': return FavSandwichSticker;
      case 'play': return FavLegoSticker;
      case 'comfort': return TeddyBearSticker;
      case 'quiet': return QuietTimeSticker;
      case 'happy': return MoodHappySticker;
      case 'calm': return MoodCalmSticker;
      case 'anxious': return MoodUnsureSticker;
      case 'tired': return MoodSleepySticker;
      case 'outside': return FavOutsideSticker;
      case 'music': return FavMusicSticker;
      case 'tablet': return TabletIpadSticker;
      case 'book': return ReadingBookSticker;
      case 'walk': return SneakersSticker;
      case 'toast': return MorningToastSticker;
      case 'apple': return AppleSticker;
      case 'love': return FavLoveHeartSticker;
      case 'stop': return FavStopSticker;
      case 'help':
      default:
        return FavHelpSosSticker;
    }
  };

  const getRoutineSticker = (iconKey?: string) => {
    switch (iconKey) {
      case 'backpack': return BackpackSticker;
      case 'sneakers': return SneakersSticker;
      case 'wash_hands': return WashHandsSticker;
      case 'toothbrush':
      default:
        return ToothbrushSticker;
    }
  };

  const getFirstThenSticker = (iconKey?: string) => {
    switch (iconKey) {
      case 'sneakers': return SneakersSticker;
      case 'wash_hands': return WashHandsSticker;
      case 'backpack': return BackpackSticker;
      case 'bubbles': return FidgetBubblesSticker;
      case 'lego': return FavLegoSticker;
      case 'snack': return FavSandwichSticker;
      case 'play': return FavLegoSticker;
      case 'toothbrush':
      default:
        return ToothbrushSticker;
    }
  };

  const renderSlotContent = (slot: WidgetSlotConfig, slotIndex: number) => {
    switch (slot.moduleType) {
      case 'quick-aac': {
        const tiles = slot.aacTiles || [];
        const isDual = tiles.length <= 2;
        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Volume2}
              title={slot.customTitle || 'Quick AAC'}
              badge="Tap to Speak"
              tone="amber"
              deepLink={{ label: 'AAC', target: 'aac', icon: 'external' }}
              onDeepLink={handleDeepLink}
            />

            <div className={`grid ${isDual ? 'grid-cols-2 gap-2' : 'grid-cols-2 gap-1.5 sm:gap-2'} w-full flex-1 items-center min-h-0 my-0.5`}>
              {tiles.map((tile) => {
                const StickerIcon = getAacSticker(tile.iconKey);

                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={(e) => handleAacTileClick(e, tile.label)}
                    className="p-1 sm:p-1.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border-2 border-stone-200/90 dark:border-slate-700 shadow-xs hover:border-amber-400 active:scale-95 transition-all flex flex-col items-center justify-center text-center gap-1 cursor-pointer group h-full min-h-[46px]"
                  >
                    <div className="w-6 h-6 shrink-0 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <StickerIcon className="w-full h-full object-contain" />
                    </div>
                    <span className="text-[10px] sm:text-xs font-black text-slate-900 dark:text-white leading-tight text-center break-words px-0.5 max-w-full">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'routine-pacer': {
        const routineState = slotRoutineState[slotIndex] || { stepIndex: 0, completed: false };
        const currentStep = ROUTINE_PRESET_STEPS[routineState.stepIndex] || ROUTINE_PRESET_STEPS[0];
        const routineTitle = routineState.completed
          ? 'Routine Finished!'
          : (slot.routineTitle || currentStep.title);
        const routineStep = routineState.completed
          ? 'All 4 Steps Done'
          : (routineState.stepIndex > 0 ? currentStep.step : (slot.routineStepText || currentStep.step));
        const routineMins = routineState.completed ? 0 : (slot.routineMinutesLeft ?? currentStep.mins);
        const RoutineSticker = getRoutineSticker(routineState.stepIndex > 0 ? currentStep.icon : (slot.routineIconKey || currentStep.icon));

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Clock}
              title={slot.customTitle || 'Visual Routine'}
              badge={routineState.completed ? 'Finished' : `${routineMins}m Left`}
              tone="emerald"
              deepLink={{ label: 'Schedule', target: 'my-routine', icon: 'external' }}
              onDeepLink={handleDeepLink}
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border flex items-center justify-center mb-1 drop-shadow-xs transition-all ${
                routineState.completed
                  ? 'bg-emerald-100 dark:bg-emerald-900/60 border-emerald-400 ring-2 ring-emerald-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200'
              }`}>
                {routineState.completed ? (
                  <Check className="w-6 h-6 text-emerald-600 dark:text-emerald-300 stroke-3" />
                ) : (
                  <RoutineSticker className="w-8 h-8 object-contain" />
                )}
              </div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight text-center">
                {routineTitle}
              </h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold text-center">
                {routineStep}
              </p>
            </div>

            {routineState.completed ? (
              <button
                type="button"
                onClick={(e) => handleResetRoutine(e, slotIndex)}
                className="w-full h-8 px-3 rounded-xl bg-stone-200 dark:bg-slate-700 hover:bg-stone-300 text-slate-800 dark:text-slate-200 font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart Routine</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => handleAdvanceRoutine(e, slotIndex)}
                className="w-full h-8 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Check className="w-3.5 h-3.5 stroke-3" />
                <span>Done (Next Step)</span>
              </button>
            )}
          </div>
        );
      }

      case 'first-then': {
        const isFirstDone = slotFirstThenDone[slotIndex] ?? false;
        const firstTitle = slot.firstTask?.title || 'Brushing';
        const FirstSticker = getFirstThenSticker(slot.firstTask?.iconKey || 'toothbrush');
        const thenTitle = slot.thenReward?.title || 'Play Time';
        const ThenSticker = getFirstThenSticker(slot.thenReward?.iconKey || 'bubbles');

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={ArrowRight}
              title={slot.customTitle || 'First • Then'}
              badge={isFirstDone ? 'Earned!' : 'Step 1 of 2'}
              tone="indigo"
            />

            <div className="flex items-center justify-between gap-1.5 my-auto w-full py-0.5">
              {/* First Task */}
              <button
                type="button"
                onClick={(e) => handleToggleFirstDone(e, slotIndex)}
                className={`flex-1 p-1.5 rounded-xl border flex flex-col items-center text-center transition-all cursor-pointer ${
                  isFirstDone
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 ring-2 ring-emerald-300/40'
                    : 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-indigo-800/80 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[9px] font-black uppercase text-indigo-700 dark:text-indigo-400 block">First</span>
                  {isFirstDone && <Check className="w-2.5 h-2.5 text-emerald-600 stroke-3" />}
                </div>
                <FirstSticker className="w-6 h-6 object-contain my-0.5" />
                <span className={`text-[10px] font-bold leading-tight ${isFirstDone ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                  {firstTitle}
                </span>
              </button>

              <ArrowRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />

              {/* Then Task */}
              <div
                className={`flex-1 p-1.5 rounded-xl border flex flex-col items-center text-center transition-all ${
                  isFirstDone
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 ring-2 ring-amber-300 shadow-xs'
                    : 'bg-white dark:bg-slate-800 border-emerald-200 dark:border-emerald-800/80'
                }`}
              >
                <span className="text-[9px] font-black uppercase text-emerald-700 dark:text-emerald-400 block mb-0.5">
                  {isFirstDone ? 'Earned!' : 'Then'}
                </span>
                <ThenSticker className="w-6 h-6 object-contain my-0.5" />
                <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 leading-tight">{thenTitle}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleToggleFirstDone(e, slotIndex)}
              className={`w-full h-8 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0 ${
                isFirstDone
                  ? 'bg-stone-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                  : 'bg-indigo-500 hover:bg-indigo-600 text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-3" />
              <span>{isFirstDone ? 'Reset First Task' : 'First Task Done'}</span>
            </button>
          </div>
        );
      }

      case 'digital-id': {
        const contactName = slot.emergencyContactName || getChildName() || 'Emergency Contact';
        const medicalNote = slot.medicalNote || 'Autistic • Uses AAC';
        const actionType = slot.emergencyActionType || 'both';
        const cleanPhone = (slot.emergencyPhone || '').replace(/[^0-9+]/g, '');
        const isSent = slotAlertSent[slotIndex];

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={ShieldAlert}
              title={slot.customTitle || 'Safety ID'}
              badge="Active SOS"
              pulseDot={true}
              tone="rose"
              deepLink={{ label: 'ID Card', target: 'id-card', icon: 'external' }}
              onDeepLink={handleDeepLink}
            />

            <div className="flex items-center gap-2 my-auto p-1.5 sm:p-2 rounded-xl bg-white dark:bg-slate-800 border border-rose-200/80 dark:border-rose-800/60 w-full">
              <IdCardSticker className="w-8 h-8 object-contain shrink-0" />
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">{contactName}</h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold truncate">{medicalNote}</p>
                {slot.emergencyPhone && (
                  <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400 truncate">
                    {slot.emergencyPhone}
                  </p>
                )}
              </div>
            </div>

            {/* ACTION AREA: Support Direct Phone Call, In-App Alert, or Both */}
            {actionType === 'both' ? (
              <div className="flex items-center gap-1.5 w-full shrink-0">
                <a
                  href={cleanPhone ? `tel:${cleanPhone}` : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    playChime('tap');
                  }}
                  className="flex-1 h-8 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] flex items-center justify-center gap-1 shadow-xs active:scale-95 transition cursor-pointer"
                  title="Direct phone call"
                >
                  <Phone className="w-3 h-3 fill-current shrink-0" />
                  <span className="truncate">Call</span>
                </a>

                <button
                  type="button"
                  onClick={(e) => handleSendCaregiverAlert(e, slotIndex)}
                  className="flex-1 h-8 px-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] flex items-center justify-center gap-1 shadow-xs active:scale-95 transition cursor-pointer"
                  title="In-app SOS alert"
                >
                  {isSent ? (
                    <>
                      <Check className="w-3 h-3 stroke-3 shrink-0" />
                      <span className="truncate">Sent!</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-3 h-3 shrink-0" />
                      <span className="truncate">App SOS</span>
                    </>
                  )}
                </button>
              </div>
            ) : actionType === 'in_app' ? (
              <button
                type="button"
                onClick={(e) => handleSendCaregiverAlert(e, slotIndex)}
                className="w-full h-8 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
              >
                {isSent ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-3" />
                    <span>Alert Sent to Caregiver!</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-3.5 h-3.5" />
                    <span>Send In-App Caregiver Alert</span>
                  </>
                )}
              </button>
            ) : (
              <a
                href={cleanPhone ? `tel:${cleanPhone}` : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  playChime('tap');
                }}
                className="w-full h-8 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
              >
                <Phone className="w-3.5 h-3.5 fill-current" />
                <span className="truncate">{slot.emergencyPhone ? `Call ${slot.emergencyPhone}` : 'Call Caregiver Phone'}</span>
              </a>
            )}
          </div>
        );
      }

      case 'soundscape': {
        const track = slot.soundscapeTrack || 'rain';
        let trackLabel = 'Gentle Rain';
        if (track === 'ocean') trackLabel = 'Ocean Waves';
        else if (track === 'brown-noise') trackLabel = 'Brown Noise';
        else if (track === 'forest') trackLabel = 'Forest Wind';

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Music}
              title={slot.customTitle || 'Soundscape'}
              badge={trackLabel}
              tone="teal"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="w-9 h-9 rounded-2xl bg-teal-100 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center mb-1">
                <FavMusicSticker className="w-7 h-7 object-contain" />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">{trackLabel}</h4>
              <div className="flex items-center justify-center gap-0.5 mt-1 h-3.5">
                {[40, 75, 55, 90, 60, 80, 45, 70].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-1 bg-teal-500 rounded-full animate-pulse"
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleActionClick(e, 'tap')}
              className="w-full h-8 px-3 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Calm</span>
            </button>
          </div>
        );
      }

      case 'calm-meter': {
        const pace = slot.breathPaceSeconds || 4;

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Wind}
              title={slot.customTitle || 'Calm Breath'}
              badge={`Box ${pace}s`}
              tone="sky"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-950/60 border-2 border-sky-300 flex items-center justify-center mb-1">
                <BreathingCloudSticker className="w-7 h-7 object-contain" />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-white">Breathe In</h4>
              <div className="w-full bg-sky-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-1">
                <div className="bg-sky-500 h-full w-2/3 rounded-full animate-pulse" />
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleActionClick(e, 'tap')}
              className="w-full h-8 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Breathe ({pace}s)</span>
            </button>
          </div>
        );
      }

      case 'spoon-budget': {
        const total = slot.totalSpoons || 5;
        const active = slot.activeSpoons || total;

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={BatteryCharging}
              title={slot.customTitle || 'Energy Spoons'}
              badge={`${active} / ${total} Spoons`}
              tone="amber"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="flex items-center justify-center gap-1 my-1">
                {Array.from({ length: total }, (_, i) => i + 1).map((s) => (
                  <div key={s} className={`w-5 h-5 flex items-center justify-center ${s > active ? 'opacity-30' : ''}`}>
                    <SpoonSticker className="w-full h-full object-contain" />
                  </div>
                ))}
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-white">{active} Spoons Active</h4>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Energy Good</p>
            </div>

            <div className="w-full h-8 px-2 rounded-xl bg-amber-500/15 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/60 flex items-center justify-center gap-1.5 text-amber-900 dark:text-amber-200 font-black text-xs shrink-0">
              <BatteryCharging className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Sensory Rested</span>
            </div>
          </div>
        );
      }

      // MODULE #8: Mood & Emotion Check-in (Logs directly to caregiver daily file)
      case 'mood-checkin': {
        const loggedInfo = slotMoodLogs[slotIndex];
        const childName = getChildName();

        const moodOptions = [
          { id: 'happy', label: 'Happy', Icon: MoodHappySticker, color: 'hover:border-amber-400' },
          { id: 'calm', label: 'Calm', Icon: MoodCalmSticker, color: 'hover:border-emerald-400' },
          { id: 'anxious', label: 'Anxious', Icon: MoodUnsureSticker, color: 'hover:border-violet-400' },
          { id: 'tired', label: 'Tired', Icon: MoodSleepySticker, color: 'hover:border-indigo-400' },
        ];

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Heart}
              title={slot.customTitle || 'Mood Check-in'}
              badge={loggedInfo ? 'Logged' : 'Daily File'}
              tone="rose"
            />

            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 w-full flex-1 items-center min-h-0 my-0.5">
              {moodOptions.map((opt) => {
                const isSelected = loggedInfo?.mood === opt.id;
                const Sticker = opt.Icon;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={(e) => handleMoodSelect(e, slotIndex, opt.id)}
                    className={`p-1 sm:p-1.5 rounded-xl sm:rounded-2xl border-2 transition-all flex flex-col items-center justify-center text-center gap-1 cursor-pointer group h-full min-h-[46px] ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 ring-2 ring-amber-400/40 shadow-xs'
                        : `bg-white dark:bg-slate-800 border-stone-200/90 dark:border-slate-700 shadow-xs ${opt.color} active:scale-95`
                    }`}
                  >
                    <div className="w-6 h-6 shrink-0 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Sticker className="w-full h-full object-contain" />
                    </div>
                    <span className="text-[10px] sm:text-xs font-black text-slate-900 dark:text-white leading-tight">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="w-full h-8 px-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center justify-center gap-1.5 text-rose-900 dark:text-rose-200 font-bold text-[10px] sm:text-[11px] truncate shrink-0">
              {loggedInfo ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 stroke-3" />
                  <span className="truncate">{loggedInfo.text}</span>
                </>
              ) : (
                <>
                  <Heart className="w-3 h-3 text-rose-500 fill-current shrink-0" />
                  <span className="truncate">Logs &ldquo;{childName} is [mood]&rdquo; to daily file</span>
                </>
              )}
            </div>
          </div>
        );
      }

      // MODULE #9: Instant Haptic Fidget (4-Bubble Silicone Pop)
      case 'haptic-fidget': {
        const poppedSet = slotFidgets[slotIndex] || new Set();
        const poppedCount = poppedSet.size;
        const allPopped = poppedCount === 4;

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={CircleDot}
              title={slot.customTitle || 'Bubble Pop'}
              badge={`${poppedCount}/4 Popped`}
              tone="sky"
            />

            <div className="grid grid-cols-2 gap-2 w-full flex-1 items-center justify-center min-h-0 my-0.5 px-3">
              {[0, 1, 2, 3].map((bubbleIdx) => {
                const isPopped = poppedSet.has(bubbleIdx);

                return (
                  <button
                    key={bubbleIdx}
                    type="button"
                    onClick={(e) => handleFidgetPop(e, slotIndex, bubbleIdx)}
                    className={`aspect-square w-11 h-11 sm:w-12 sm:h-12 mx-auto rounded-full transition-all flex items-center justify-center cursor-pointer ${
                      isPopped
                        ? 'bg-sky-600 dark:bg-sky-700 shadow-inner ring-2 ring-sky-300/40 border border-sky-700 scale-95'
                        : 'bg-linear-to-b from-sky-200 to-sky-300 dark:from-slate-700 dark:to-slate-800 shadow-md border-2 border-sky-100 dark:border-slate-600 hover:scale-105 active:scale-90'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full border flex items-center justify-center transition-transform ${
                        isPopped
                          ? 'border-sky-300/50 bg-sky-700 scale-90'
                          : 'border-white/60 bg-sky-100/40'
                      }`}
                    >
                      <CircleDot className={`w-3.5 h-3.5 ${isPopped ? 'text-sky-200' : 'text-sky-600 dark:text-sky-300'}`} />
                    </div>
                  </button>
                );
              })}
            </div>

            {allPopped ? (
              <button
                type="button"
                onClick={(e) => handleResetFidget(e, slotIndex)}
                className="w-full h-8 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>All Popped! Reset</span>
              </button>
            ) : (
              <div className="w-full h-8 px-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 flex items-center justify-center gap-1.5 text-sky-800 dark:text-sky-300 font-bold text-[11px] shrink-0">
                <span>{4 - poppedCount} bubbles remaining to pop</span>
              </div>
            )}
          </div>
        );
      }

      // MODULE #10: Visual Pie Timer (Shrinking colored disk for pre-readers)
      case 'pie-timer': {
        const timerMins = slot.pieTimerMinutes || 10;
        const timerState = slotTimers[slotIndex] || {
          running: false,
          secondsLeft: timerMins * 60,
          total: timerMins * 60,
        };

        const fraction = timerState.total > 0 ? timerState.secondsLeft / timerState.total : 0;
        const minutesLeft = Math.floor(timerState.secondsLeft / 60);
        const secondsRemainder = timerState.secondsLeft % 60;
        const timeDisplay = `${minutesLeft}:${secondsRemainder < 10 ? '0' : ''}${secondsRemainder}`;

        // Compute SVG Pie Wedge Path for fraction (0 to 1)
        // Center: 50, 50, Radius: 40
        const angle = fraction * 360;
        const rad = (angle - 90) * (Math.PI / 180);
        const endX = 50 + 40 * Math.cos(rad);
        const endY = 50 + 40 * Math.sin(rad);
        const largeArc = angle > 180 ? 1 : 0;
        const wedgePath =
          fraction >= 0.999
            ? 'M 50 10 A 40 40 0 1 1 49.99 10 Z'
            : fraction <= 0.001
            ? ''
            : `M 50 50 L 50 10 A 40 40 0 ${largeArc} 1 ${endX} ${endY} Z`;

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Clock}
              title={slot.customTitle || 'Visual Timer'}
              badge={`${timerMins}m Disk`}
              tone="amber"
              deepLink={{ label: 'Timer', target: 'pie-timer', icon: 'maximize' }}
              onDeepLink={handleDeepLink}
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="relative w-16 h-16 sm:w-18 sm:h-18 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-xs -rotate-90">
                  {/* Outer Ring */}
                  <circle cx="50" cy="50" r="42" fill="#FAF7EE" stroke="#E2E8F0" strokeWidth="4" />
                  {/* Colored Shrinking Wedge */}
                  {wedgePath && (
                    <path
                      d={wedgePath}
                      fill="#F59E0B"
                      className="transition-all duration-300"
                    />
                  )}
                  {/* Center Dot */}
                  <circle cx="50" cy="50" r="6" fill="#78350F" />
                </svg>
                {/* Center Digital Overlay */}
                <span className="absolute text-[10px] sm:text-xs font-black text-slate-900 dark:text-white bg-white/90 dark:bg-slate-900/90 px-1 py-0.5 rounded shadow-2xs">
                  {timeDisplay}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold mt-1">
                Visual countdown disk
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => handleToggleTimer(e, slotIndex, timerMins)}
              className="w-full h-8 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
            >
              {timerState.running ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Pause Timer</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{timerState.secondsLeft < timerState.total ? 'Resume' : 'Start Timer'}</span>
                </>
              )}
            </button>
          </div>
        );
      }

      default:
        return (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center">
            <Plus className="w-6 h-6 text-slate-400 mb-1" />
            <span className="text-xs font-bold text-slate-500">Tap to Add Module</span>
          </div>
        );
    }
  };

  const getContainerThemeClasses = () => {
    switch (widget.themeId) {
      case 'theme-turtle':
        return 'bg-[#F2F9F5] dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800';
      case 'theme-dino':
        return 'bg-[#FAF5EE] dark:bg-stone-900/60 border-amber-300 dark:border-amber-800';
      case 'theme-frog':
        return 'bg-[#F5FAF0] dark:bg-lime-950/50 border-lime-300 dark:border-lime-800';
      case 'theme-slate':
        return 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700';
      case 'theme-classic':
      default:
        return 'bg-[#FAF7EE] dark:bg-slate-900 border-stone-200/90 dark:border-slate-700';
    }
  };

  // Layout sizing containers
  const getContainerClasses = () => {
    const themeClass = getContainerThemeClasses();
    switch (widget.size) {
      case 'small':
        return `w-full max-w-[280px] aspect-square rounded-[2rem] p-3 sm:p-3.5 shadow-lg border-2 ${themeClass} flex flex-col items-center justify-center`;
      case 'medium':
        return `w-full max-w-[580px] rounded-[2rem] p-3 sm:p-3.5 shadow-lg border-2 ${themeClass} grid grid-cols-1 min-[480px]:grid-cols-2 gap-2.5 sm:gap-3`;
      case 'large':
        return `w-full max-w-[560px] aspect-square rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-3`;
      case 'tablet_xl':
        return `w-full max-w-5xl rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3`;
    }
  };

  return (
    <div className={`relative ${getContainerClasses()} ${className}`}>
      {widget.slots.map((slot, index) => {
        const isSelected = activeSlotIndex === index;
        return (
          <div
            key={slot.slotId || index}
            onClick={() => onSlotClick && onSlotClick(index)}
            className={`w-full h-full rounded-2xl bg-white/95 dark:bg-slate-800/95 border-2 transition-all relative overflow-hidden flex flex-col justify-between min-h-[178px] ${
              isSelected
                ? 'border-amber-500 ring-4 ring-amber-400/30 shadow-md'
                : 'border-stone-200/80 dark:border-slate-700 hover:border-amber-300'
            } ${onSlotClick ? 'cursor-pointer hover:scale-[1.01]' : ''}`}
          >
            {renderSlotContent(slot, index)}
          </div>
        );
      })}
    </div>
  );
};
