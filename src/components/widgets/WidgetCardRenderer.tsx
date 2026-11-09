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
  Minus,
  BatteryCharging,
  Wind,
  Heart,
  CircleDot,
  RotateCcw,
  Pause,
  Bell,
  ExternalLink,
  Maximize2,
  MessageSquare,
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
import { WidgetConfig, WidgetSlotConfig, DEFAULT_AAC_TILES } from '../../types/widgets';
import { playChime, speakText } from '../../utils/audio';
import { logCaregiverMoodCheckin, getChildName } from '../../services/caregiverDailyLog';
import { sendCaregiverAlert, sendCaregiverMessage, getPairingCode } from '../../services/caregiverSync';

export type SlotLayoutVariant = 'standard' | 'wide' | 'full-large';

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
  const [slotSoundscapeTracks, setSlotSoundscapeTracks] = useState<Record<number, 'rain' | 'ocean' | 'brown-noise' | 'forest'>>({});
  const [slotSoundscapePlaying, setSlotSoundscapePlaying] = useState<Record<number, boolean>>({});
  const [slotActiveSpoons, setSlotActiveSpoons] = useState<Record<number, number>>({});
  const [slotCommNotice, setSlotCommNotice] = useState<Record<number, string | null>>({});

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
              playChime('complete');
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
    playChime('complete');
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
    playChime('complete');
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

  const handleActionClick = (e: React.MouseEvent, chime: 'complete' | 'tap' = 'tap') => {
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
    playChime('complete');
    speakText('Caregiver alert sent.');
    setSlotAlertSent((prev) => ({ ...prev, [slotIndex]: true }));

    try {
      await sendCaregiverAlert({
        childName: getChildName(),
        emotion: 'need_help',
        label: 'Need Help',
        emoji: 'sos',
        note: 'Emergency Safety ID SOS Alert triggered from widget',
      });
    } catch (err) {
      console.warn('Failed to dispatch caregiver alert:', err);
    }

    setTimeout(() => {
      setSlotAlertSent((prev) => ({ ...prev, [slotIndex]: false }));
    }, 3500);
  };

  const handleAdjustSpoons = (e: React.MouseEvent, slotIndex: number, delta: number, total: number) => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');
    setSlotActiveSpoons((prev) => {
      const current = prev[slotIndex] ?? total;
      const next = Math.max(0, Math.min(total, current + delta));
      return { ...prev, [slotIndex]: next };
    });
  };

  const handleSelectSoundscapeTrack = (e: React.MouseEvent, slotIndex: number, track: 'rain' | 'ocean' | 'brown-noise' | 'forest') => {
    e.stopPropagation();
    if (!interactive) return;
    playChime('tap');
    setSlotSoundscapeTracks((prev) => ({ ...prev, [slotIndex]: track }));
  };

  const handleToggleSoundscape = (e: React.MouseEvent, slotIndex: number, trackName: string) => {
    e.stopPropagation();
    if (!interactive) return;
    setSlotSoundscapePlaying((prev) => {
      const willPlay = !prev[slotIndex];
      playChime(willPlay ? 'complete' : 'tap');
      speakText(willPlay ? `Playing ${trackName}` : 'Paused soundscape');
      return { ...prev, [slotIndex]: willPlay };
    });
  };

  const handleFidgetPop = (e: React.MouseEvent, slotIndex: number, bubbleIdx: number, totalBubbles: number = 4) => {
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
        if (currentSet.size === totalBubbles) {
          playChime('complete');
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

  const renderSlotContent = (slot: WidgetSlotConfig, slotIndex: number, variant: SlotLayoutVariant = 'standard') => {
    switch (slot.moduleType) {
      case 'quick-aac': {
        const tiles = (slot.aacTiles && slot.aacTiles.length > 0) ? slot.aacTiles : DEFAULT_AAC_TILES;

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
              <SlotHeader
                icon={Volume2}
                title={slot.customTitle || 'Quick AAC Talker'}
                badge="Tap to Speak"
                tone="amber"
                deepLink={{ label: 'AAC', target: 'aac', icon: 'external' }}
                onDeepLink={handleDeepLink}
              />

              <div className={`grid ${tiles.length <= 2 ? 'grid-cols-2 gap-3' : 'grid-cols-4 gap-2'} w-full flex-1 items-center min-h-0 my-0.5`}>
                {tiles.slice(0, 8).map((tile) => {
                  const StickerIcon = getAacSticker(tile.iconKey);
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={(e) => handleAacTileClick(e, tile.label)}
                      className="p-1.5 sm:p-2 rounded-2xl bg-white dark:bg-slate-800 border-2 border-stone-200/90 dark:border-slate-700 shadow-xs hover:border-amber-400 active:scale-95 transition-all flex flex-col items-center justify-center text-center gap-1 cursor-pointer group h-full min-h-[58px]"
                    >
                      <div className="w-8 h-8 shrink-0 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <StickerIcon className="w-full h-full object-contain" />
                      </div>
                      <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight text-center break-words px-0.5 max-w-full">
                        {tile.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-4 sm:p-5 gap-3">
              <SlotHeader
                icon={Volume2}
                title={slot.customTitle || 'Quick AAC Speech Board'}
                badge="1-Tap Instant Speech"
                tone="amber"
                deepLink={{ label: 'Open AAC', target: 'aac', icon: 'maximize' }}
                onDeepLink={handleDeepLink}
              />

              <div className={`grid ${tiles.length <= 4 ? 'grid-cols-2 grid-rows-2 gap-3.5' : 'grid-cols-3 gap-3'} w-full flex-1 items-stretch min-h-0 my-1`}>
                {tiles.slice(0, 6).map((tile) => {
                  const StickerIcon = getAacSticker(tile.iconKey);
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={(e) => handleAacTileClick(e, tile.label)}
                      className="p-3 sm:p-4 rounded-3xl bg-white dark:bg-slate-800 border-2 border-stone-200/90 dark:border-slate-700 shadow-sm hover:border-amber-400 active:scale-95 transition-all flex flex-col items-center justify-center text-center gap-2 cursor-pointer group h-full min-h-[90px]"
                    >
                      <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <StickerIcon className="w-full h-full object-contain" />
                      </div>
                      <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight text-center break-words px-1 max-w-full">
                        {tile.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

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

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
              <SlotHeader
                icon={Clock}
                title={slot.customTitle || 'Visual Routine Pacer'}
                badge={routineState.completed ? 'Finished' : `${routineMins}m Left`}
                tone="emerald"
                deepLink={{ label: 'Schedule', target: 'my-routine', icon: 'external' }}
                onDeepLink={handleDeepLink}
              />

              <div className="flex items-center justify-between gap-3 my-auto w-full py-1">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 drop-shadow-xs transition-all ${
                    routineState.completed
                      ? 'bg-emerald-100 dark:bg-emerald-900/60 border-emerald-400 ring-2 ring-emerald-300'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200'
                  }`}>
                    {routineState.completed ? (
                      <Check className="w-7 h-7 text-emerald-600 dark:text-emerald-300 stroke-3" />
                    ) : (
                      <RoutineSticker className="w-9 h-9 object-contain" />
                    )}
                  </div>
                  <div className="text-left min-w-0">
                    <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight truncate">
                      {routineTitle}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mt-0.5 truncate">
                      {routineStep} • <span className="text-emerald-600 dark:text-emerald-400">{routineMins}m remaining</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="hidden sm:flex items-center gap-1.5 mr-1">
                    {ROUTINE_PRESET_STEPS.map((s, idx) => {
                      const isPast = routineState.completed || idx < routineState.stepIndex;
                      const isCur = !routineState.completed && idx === routineState.stepIndex;
                      return (
                        <div
                          key={idx}
                          className={`w-7 h-7 rounded-xl border flex items-center justify-center text-[10px] font-black transition-all ${
                            isPast
                              ? 'bg-emerald-500 text-white border-emerald-600'
                              : isCur
                              ? 'bg-amber-400 text-amber-950 border-amber-500 ring-2 ring-amber-300 animate-pulse'
                              : 'bg-stone-100 dark:bg-slate-700 text-stone-500 border-stone-200'
                          }`}
                          title={s.title}
                        >
                          {isPast ? <Check className="w-3.5 h-3.5 stroke-3" /> : idx + 1}
                        </div>
                      );
                    })}
                  </div>

                  {routineState.completed ? (
                    <button
                      type="button"
                      onClick={(e) => handleResetRoutine(e, slotIndex)}
                      className="h-9 sm:h-10 px-3 sm:px-4 rounded-xl bg-stone-200 dark:bg-slate-700 hover:bg-stone-300 text-slate-800 dark:text-slate-200 font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restart</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => handleAdvanceRoutine(e, slotIndex)}
                      className="h-9 sm:h-10 px-3 sm:px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      <Check className="w-4 h-4 stroke-3" />
                      <span>Done (Next)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-4 sm:p-5 gap-3">
              <SlotHeader
                icon={Clock}
                title={slot.customTitle || 'Visual Routine Pacer'}
                badge={routineState.completed ? 'All Finished' : `${routineMins}m Remaining`}
                tone="emerald"
                deepLink={{ label: 'View Schedule', target: 'my-routine', icon: 'maximize' }}
                onDeepLink={handleDeepLink}
              />

              <div className="flex flex-col items-center justify-center text-center my-auto py-2">
                <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-3xl border flex items-center justify-center mb-2 drop-shadow-sm transition-all ${
                  routineState.completed
                    ? 'bg-emerald-100 dark:bg-emerald-900/60 border-emerald-400 ring-4 ring-emerald-300'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 ring-4 ring-emerald-100'
                }`}>
                  {routineState.completed ? (
                    <Check className="w-10 h-10 text-emerald-600 dark:text-emerald-300 stroke-3" />
                  ) : (
                    <RoutineSticker className="w-14 h-14 object-contain" />
                  )}
                </div>
                <h4 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
                  {routineTitle}
                </h4>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-bold mt-1">
                  {routineStep} • <span className="text-emerald-600 dark:text-emerald-400">{routineMins} mins left</span>
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full mt-4">
                  {ROUTINE_PRESET_STEPS.map((s, idx) => {
                    const isPast = routineState.completed || idx < routineState.stepIndex;
                    const isCur = !routineState.completed && idx === routineState.stepIndex;
                    const StepSticker = getRoutineSticker(s.icon);
                    return (
                      <div
                        key={idx}
                        className={`p-2 rounded-2xl border-2 flex flex-col items-center text-center transition-all ${
                          isPast
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                            : isCur
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-950 dark:text-amber-200 ring-2 ring-amber-400/40 shadow-xs'
                            : 'bg-white dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-stone-500'
                        }`}
                      >
                        <div className="w-8 h-8 flex items-center justify-center my-1">
                          {isPast ? <Check className="w-6 h-6 text-emerald-600 stroke-3" /> : <StepSticker className="w-full h-full object-contain" />}
                        </div>
                        <span className="text-[11px] font-black leading-tight line-clamp-1">{s.title}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {routineState.completed ? (
                <button
                  type="button"
                  onClick={(e) => handleResetRoutine(e, slotIndex)}
                  className="w-full h-11 px-4 rounded-2xl bg-stone-200 dark:bg-slate-700 hover:bg-stone-300 text-slate-800 dark:text-slate-200 font-black text-sm flex items-center justify-center gap-2 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart Entire Routine</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => handleAdvanceRoutine(e, slotIndex)}
                  className="w-full h-12 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Check className="w-5 h-5 stroke-3" />
                  <span>Done (Next Step)</span>
                </button>
              )}
            </div>
          );
        }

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

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
              <SlotHeader
                icon={ArrowRight}
                title={slot.customTitle || 'First • Then Board'}
                badge={isFirstDone ? 'Earned!' : 'Step 1 of 2'}
                tone="indigo"
              />

              <div className="flex items-center justify-between gap-3 my-auto w-full py-1">
                <button
                  type="button"
                  onClick={(e) => handleToggleFirstDone(e, slotIndex)}
                  className={`flex-1 p-2.5 rounded-2xl border-2 flex items-center gap-3 text-left transition-all cursor-pointer ${
                    isFirstDone
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 ring-2 ring-emerald-300/40'
                      : 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-indigo-800/80 hover:border-indigo-400'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center shrink-0">
                    <FirstSticker className="w-8 h-8 object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-400">First</span>
                      {isFirstDone && <Check className="w-3 h-3 text-emerald-600 stroke-3" />}
                    </div>
                    <span className={`text-xs sm:text-sm font-black truncate block ${isFirstDone ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                      {firstTitle}
                    </span>
                  </div>
                </button>

                <ArrowRight className="w-5 h-5 text-indigo-400 shrink-0" />

                <div
                  className={`flex-1 p-2.5 rounded-2xl border-2 flex items-center gap-3 text-left transition-all ${
                    isFirstDone
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 ring-2 ring-amber-300 shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-emerald-200 dark:border-emerald-800/80'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center shrink-0">
                    <ThenSticker className="w-8 h-8 object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400 block">
                      {isFirstDone ? 'Earned!' : 'Then'}
                    </span>
                    <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate block">
                      {thenTitle}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleToggleFirstDone(e, slotIndex)}
                  className={`h-10 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0 ${
                    isFirstDone
                      ? 'bg-stone-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                      : 'bg-indigo-500 hover:bg-indigo-600 text-white'
                  }`}
                >
                  <Check className="w-4 h-4 stroke-3" />
                  <span>{isFirstDone ? 'Reset' : 'First Done'}</span>
                </button>
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-4 sm:p-5 gap-3">
              <SlotHeader
                icon={ArrowRight}
                title={slot.customTitle || 'First • Then Board'}
                badge={isFirstDone ? 'Reward Unlocked!' : 'Step 1 of 2'}
                tone="indigo"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-auto w-full py-2 items-center">
                <button
                  type="button"
                  onClick={(e) => handleToggleFirstDone(e, slotIndex)}
                  className={`p-4 rounded-3xl border-2 flex flex-col items-center text-center justify-center gap-2 transition-all cursor-pointer ${
                    isFirstDone
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 ring-4 ring-emerald-300/40'
                      : 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-indigo-800/80 hover:border-indigo-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black uppercase text-indigo-700 dark:text-indigo-400">First Task</span>
                    {isFirstDone && <Check className="w-4 h-4 text-emerald-600 stroke-3" />}
                  </div>
                  <div className="w-16 h-16 flex items-center justify-center my-1">
                    <FirstSticker className="w-full h-full object-contain" />
                  </div>
                  <h4 className={`text-base sm:text-lg font-black ${isFirstDone ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {firstTitle}
                  </h4>
                </button>

                <div
                  className={`p-4 rounded-3xl border-2 flex flex-col items-center text-center justify-center gap-2 transition-all ${
                    isFirstDone
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 ring-4 ring-amber-300 shadow-md'
                      : 'bg-white dark:bg-slate-800 border-emerald-200 dark:border-emerald-800/80'
                  }`}
                >
                  <span className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-400">
                    {isFirstDone ? 'Reward Earned!' : 'Then Reward'}
                  </span>
                  <div className="w-16 h-16 flex items-center justify-center my-1">
                    <ThenSticker className="w-full h-full object-contain" />
                  </div>
                  <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {thenTitle}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => handleToggleFirstDone(e, slotIndex)}
                className={`w-full h-12 px-4 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer shrink-0 ${
                  isFirstDone
                    ? 'bg-stone-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                    : 'bg-indigo-500 hover:bg-indigo-600 text-white'
                }`}
              >
                <Check className="w-5 h-5 stroke-3" />
                <span>{isFirstDone ? 'Reset First Task' : 'First Task Done (Unlock Reward)'}</span>
              </button>
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={ArrowRight}
              title={slot.customTitle || 'First • Then'}
              badge={isFirstDone ? 'Earned!' : 'Step 1 of 2'}
              tone="indigo"
            />

            <div className="flex items-center justify-between gap-1.5 my-auto w-full py-0.5">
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

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3.5 gap-2">
              <SlotHeader
                icon={ShieldAlert}
                title={slot.customTitle || 'Emergency Safety ID'}
                badge="Active SOS"
                pulseDot={true}
                tone="rose"
                deepLink={{ label: 'ID Card', target: 'id-card', icon: 'external' }}
                onDeepLink={handleDeepLink}
              />

              <div className="flex items-center justify-between gap-3 my-auto w-full">
                <div className="flex items-center gap-3 min-w-0 flex-1 p-2 rounded-2xl bg-white dark:bg-slate-800 border border-rose-200/90 dark:border-rose-800/60 shadow-xs">
                  <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                    <IdCardSticker className="w-10 h-10 object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">{contactName}</h4>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300 shrink-0">
                        Primary Contact
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-bold truncate mt-0.5">{medicalNote}</p>
                    {slot.emergencyPhone && (
                      <p className="text-xs font-black text-rose-600 dark:text-rose-400 truncate mt-0.5">
                        📞 {slot.emergencyPhone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2 shrink-0">
                  {(actionType === 'both' || actionType === 'phone') && (
                    <a
                      href={cleanPhone ? `tel:${cleanPhone}` : undefined}
                      onClick={(e) => {
                        e.stopPropagation();
                        playChime('tap');
                      }}
                      className="h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer"
                      title="Direct phone call"
                    >
                      <Phone className="w-4 h-4 fill-current shrink-0" />
                      <span>{slot.emergencyPhone ? 'Call Caregiver' : 'Call'}</span>
                    </a>
                  )}

                  {(actionType === 'both' || actionType === 'in_app') && (
                    <button
                      type="button"
                      onClick={(e) => handleSendCaregiverAlert(e, slotIndex)}
                      className="h-10 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer"
                      title="In-app SOS alert"
                    >
                      {isSent ? (
                        <>
                          <Check className="w-4 h-4 stroke-3 shrink-0" />
                          <span>Alert Dispatched!</span>
                        </>
                      ) : (
                        <>
                          <Bell className="w-4 h-4 shrink-0" />
                          <span>Send SOS</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="w-full px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 flex items-center justify-between text-[11px] text-rose-900 dark:text-rose-200 font-semibold shrink-0">
                <span>Non-Verbal / Communicates using Lumina AAC</span>
                <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">1-Tap Caregiver SOS</span>
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-5 gap-3.5">
              <SlotHeader
                icon={ShieldAlert}
                title={slot.customTitle || 'Emergency Safety ID & Medical Card'}
                badge="Active SOS Profile"
                pulseDot={true}
                tone="rose"
                deepLink={{ label: 'Full ID Profile', target: 'id-card', icon: 'maximize' }}
                onDeepLink={handleDeepLink}
              />

              <div className="my-auto flex flex-col items-center text-center p-4 rounded-3xl bg-linear-to-b from-rose-50 to-white dark:from-rose-950/30 dark:to-slate-800 border-2 border-rose-200 dark:border-rose-900/60 shadow-sm w-full">
                <div className="w-20 h-20 rounded-2xl bg-white dark:bg-slate-700 border-2 border-rose-300 dark:border-rose-700 p-2 shadow-sm mb-3">
                  <IdCardSticker className="w-full h-full object-contain" />
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  {contactName}
                </h3>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200 text-xs font-black">
                  {medicalNote}
                </span>

                {slot.emergencyPhone && (
                  <p className="mt-2 text-sm font-black text-rose-600 dark:text-rose-400 tracking-wide font-mono">
                    {slot.emergencyPhone}
                  </p>
                )}

                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 font-semibold max-w-sm">
                  In case of disorientation, please stay calm, speak in simple sentences, and contact the caregiver or tap SOS below.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full shrink-0">
                <a
                  href={cleanPhone ? `tel:${cleanPhone}` : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    playChime('tap');
                  }}
                  className="h-12 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
                >
                  <Phone className="w-4 h-4 fill-current shrink-0" />
                  <span>Call {slot.emergencyPhone ? slot.emergencyPhone : 'Caregiver'}</span>
                </a>

                <button
                  type="button"
                  onClick={(e) => handleSendCaregiverAlert(e, slotIndex)}
                  className="h-12 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
                >
                  {isSent ? (
                    <>
                      <Check className="w-4 h-4 stroke-3 shrink-0" />
                      <span>Alert Sent to Caregiver!</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-4 h-4 shrink-0" />
                      <span>Dispatch Caregiver Alert</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        }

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
        const activeTrack = slotSoundscapeTracks[slotIndex] || slot.soundscapeTrack || 'rain';
        const isPlaying = slotSoundscapePlaying[slotIndex] || false;

        const trackMap: Record<string, { label: string; desc: string }> = {
          'rain': { label: 'Gentle Rain', desc: 'Soothing rainfall' },
          'ocean': { label: 'Ocean Waves', desc: 'Rhythmic tides' },
          'brown-noise': { label: 'Brown Noise', desc: 'Warm deep tone' },
          'forest': { label: 'Forest Wind', desc: 'Gentle canopy rustle' },
        };
        const currentMeta = trackMap[activeTrack] || trackMap['rain'];

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3.5 gap-2">
              <SlotHeader
                icon={Music}
                title={slot.customTitle || 'Calm Soundscape'}
                badge={isPlaying ? `Playing ${currentMeta.label}` : currentMeta.label}
                pulseDot={isPlaying}
                tone="teal"
              />

              <div className="flex items-center justify-between gap-3 my-auto w-full">
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="w-11 h-11 rounded-2xl bg-teal-100 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center">
                    <FavMusicSticker className="w-8 h-8 object-contain" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">{currentMeta.label}</h4>
                    <div className="flex items-center gap-0.5 mt-1 h-3">
                      {[40, 75, 55, 90, 60, 80, 45, 70].map((h, i) => (
                        <span
                          key={i}
                          style={{ height: isPlaying ? `${h}%` : '20%' }}
                          className={`w-1 rounded-full transition-all duration-300 ${isPlaying ? 'bg-teal-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Track selector chips */}
                <div className="flex items-center gap-1.5 flex-1 justify-center min-w-0 overflow-x-auto py-1">
                  {(['rain', 'ocean', 'brown-noise', 'forest'] as const).map((tId) => (
                    <button
                      key={tId}
                      type="button"
                      onClick={(e) => handleSelectSoundscapeTrack(e, slotIndex, tId)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-black border transition-all cursor-pointer whitespace-nowrap active:scale-95 ${
                        activeTrack === tId
                          ? 'bg-teal-500 text-white border-teal-600 shadow-xs ring-2 ring-teal-400/30'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:border-teal-400'
                      }`}
                    >
                      {trackMap[tId].label}
                    </button>
                  ))}
                </div>

                {/* Play/Pause Button */}
                <button
                  type="button"
                  onClick={(e) => handleToggleSoundscape(e, slotIndex, currentMeta.label)}
                  className={`h-10 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0 ${
                    isPlaying
                      ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                      : 'bg-teal-500 hover:bg-teal-600 text-white'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play Calm</span>
                    </>
                  )}
                </button>
              </div>

              <div className="w-full px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-bold text-[10px] flex items-center justify-between shrink-0">
                <span>{currentMeta.desc}</span>
                <span>Looping sensory soundscape</span>
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-5 gap-3.5">
              <SlotHeader
                icon={Music}
                title={slot.customTitle || 'Sensory Soundscape Studio'}
                badge={isPlaying ? `Playing • ${currentMeta.label}` : 'Calm Audio'}
                pulseDot={isPlaying}
                tone="teal"
              />

              <div className="flex flex-col items-center justify-center text-center my-auto py-2">
                <div className="relative w-18 h-18 rounded-3xl bg-teal-100 dark:bg-teal-950/70 border-2 border-teal-300 dark:border-teal-700 flex items-center justify-center mb-2 shadow-sm">
                  <FavMusicSticker className="w-12 h-12 object-contain" />
                  {isPlaying && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-teal-500 animate-ping" />
                  )}
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">{currentMeta.label}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">{currentMeta.desc}</p>

                {/* Animated sound wave bars */}
                <div className="flex items-center justify-center gap-1.5 mt-3 h-6 w-48">
                  {[35, 65, 95, 45, 80, 100, 60, 85, 50, 75, 40].map((h, i) => (
                    <span
                      key={i}
                      style={{ height: isPlaying ? `${h}%` : '15%' }}
                      className={`w-1.5 rounded-full transition-all duration-300 ${isPlaying ? 'bg-teal-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'}`}
                    />
                  ))}
                </div>
              </div>

              {/* 4 Track Cards in 2x2 Grid */}
              <div className="grid grid-cols-2 gap-2.5 w-full">
                {(['rain', 'ocean', 'brown-noise', 'forest'] as const).map((tId) => {
                  const isCur = activeTrack === tId;
                  return (
                    <button
                      key={tId}
                      type="button"
                      onClick={(e) => handleSelectSoundscapeTrack(e, slotIndex, tId)}
                      className={`p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between ${
                        isCur
                          ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 ring-2 ring-teal-400/30 shadow-xs'
                          : 'bg-white dark:bg-slate-800 border-stone-200 dark:border-slate-700 hover:border-teal-300'
                      }`}
                    >
                      <div>
                        <h4 className="text-xs font-black text-slate-900 dark:text-white">{trackMap[tId].label}</h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">{trackMap[tId].desc}</p>
                      </div>
                      {isCur && isPlaying && (
                        <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse shrink-0 ml-1" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Bottom Large Play/Pause Toggle */}
              <button
                type="button"
                onClick={(e) => handleToggleSoundscape(e, slotIndex, currentMeta.label)}
                className={`w-full h-12 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition cursor-pointer shrink-0 ${
                  isPlaying
                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                    : 'bg-teal-500 hover:bg-teal-600 text-white'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Pause Soundscape</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play {currentMeta.label}</span>
                  </>
                )}
              </button>
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Music}
              title={slot.customTitle || 'Soundscape'}
              badge={currentMeta.label}
              tone="teal"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
              <div className="w-9 h-9 rounded-2xl bg-teal-100 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center mb-1">
                <FavMusicSticker className="w-7 h-7 object-contain" />
              </div>
              <h4 className="text-xs font-black text-slate-900 dark:text-white leading-tight">{currentMeta.label}</h4>
              <div className="flex items-center justify-center gap-0.5 mt-1 h-3.5">
                {[40, 75, 55, 90, 60, 80, 45, 70].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: isPlaying ? `${h}%` : `${h * 0.4}%` }}
                    className={`w-1 rounded-full ${isPlaying ? 'bg-teal-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'}`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleToggleSoundscape(e, slotIndex, currentMeta.label)}
              className={`w-full h-8 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0 ${
                isPlaying ? 'bg-amber-500 hover:bg-amber-600 text-slate-950' : 'bg-teal-500 hover:bg-teal-600 text-white'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Calm</span>
                </>
              )}
            </button>
          </div>
        );
      }

      case 'calm-meter': {
        const pace = slot.breathPaceSeconds || 4;

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3.5 gap-2">
              <SlotHeader
                icon={Wind}
                title={slot.customTitle || 'Calm Breathing'}
                badge={`Box ${pace}s`}
                tone="sky"
              />

              <div className="flex items-center justify-between gap-4 my-auto w-full">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-12 h-12 rounded-full bg-sky-100 dark:bg-sky-950/60 border-2 border-sky-300 dark:border-sky-700 flex items-center justify-center">
                    <BreathingCloudSticker className="w-9 h-9 object-contain" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">Breathe In • Hold • Out</h4>
                    <p className="text-[11px] text-sky-600 dark:text-sky-400 font-bold">Guided {pace}-second rhythm</p>
                  </div>
                </div>

                {/* Animated breathing bar */}
                <div className="flex-1 max-w-xs bg-sky-100 dark:bg-slate-700 h-3 rounded-full overflow-hidden">
                  <div className="bg-sky-500 h-full w-3/4 rounded-full animate-pulse" />
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    handleActionClick(e, 'tap');
                    speakText('Inhale, two, three, four. Exhale.');
                  }}
                  className="h-10 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>Breathe ({pace}s)</span>
                </button>
              </div>

              <div className="w-full px-2.5 py-1 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 flex items-center justify-between text-[10px] text-sky-800 dark:text-sky-300 font-bold shrink-0">
                <span>Inhale ({pace}s) → Hold ({pace}s) → Exhale ({pace}s)</span>
                <span>Calms nervous system</span>
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-5 gap-3.5">
              <SlotHeader
                icon={Wind}
                title={slot.customTitle || 'Sensory Box Breathing Station'}
                badge={`${pace}s Rhythm`}
                tone="sky"
              />

              <div className="my-auto flex flex-col items-center justify-center text-center py-2">
                <div className="relative w-28 h-28 rounded-full bg-sky-100 dark:bg-sky-950/60 border-4 border-sky-300 dark:border-sky-600 flex items-center justify-center mb-3 shadow-md">
                  <div className="w-20 h-20 rounded-full bg-sky-200/60 dark:bg-sky-800/40 flex items-center justify-center animate-pulse">
                    <BreathingCloudSticker className="w-14 h-14 object-contain" />
                  </div>
                  <span className="absolute inset-0 rounded-full border-2 border-sky-400 animate-ping opacity-25" />
                </div>

                <h3 className="text-lg font-black text-slate-900 dark:text-white">Breathe In... 4, 3, 2, 1</h3>
                <p className="text-xs text-sky-700 dark:text-sky-300 font-bold mt-1 max-w-xs">
                  Slow rhythmic box breathing grounds sensory overload and resets your nervous system.
                </p>

                {/* 4-Phase Box Breathing Indicator */}
                <div className="grid grid-cols-4 gap-2 w-full max-w-sm mt-4">
                  {[
                    { label: 'Inhale', sec: `${pace}s` },
                    { label: 'Hold', sec: `${pace}s` },
                    { label: 'Exhale', sec: `${pace}s` },
                    { label: 'Rest', sec: `${pace}s` },
                  ].map((phase, i) => (
                    <div key={i} className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-center">
                      <span className="text-[10px] font-black uppercase text-sky-600 dark:text-sky-400 block">{phase.label}</span>
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200">{phase.sec}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  handleActionClick(e, 'complete');
                  speakText('Breathe in gently... and release.');
                }}
                className="w-full h-12 px-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition cursor-pointer shrink-0"
              >
                <Wind className="w-4 h-4" />
                <span>Take a Guided Breath ({pace}s)</span>
              </button>
            </div>
          );
        }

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
        const active = slotActiveSpoons[slotIndex] ?? (slot.activeSpoons || total);
        const percent = Math.round((active / total) * 100);

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3.5 gap-2">
              <SlotHeader
                icon={BatteryCharging}
                title={slot.customTitle || 'Energy Spoons'}
                badge={`${active} / ${total} Spoons`}
                tone="amber"
              />

              <div className="flex items-center justify-between gap-3 my-auto w-full">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 flex items-center justify-center">
                    <BatteryCharging className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">{active} Spoons Left</h4>
                    <p className={`text-[11px] font-bold ${active <= 1 ? 'text-rose-600' : active <= 3 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {active <= 1 ? 'Sensory Depleted' : active <= 3 ? 'Conserving Energy' : 'Energy Good'}
                    </p>
                  </div>
                </div>

                {/* Wide Spoons Display */}
                <div className="flex items-center justify-center gap-1.5 flex-1 min-w-0 py-1">
                  {Array.from({ length: total }, (_, i) => i + 1).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!interactive) return;
                        playChime('tap');
                        setSlotActiveSpoons((prev) => ({ ...prev, [slotIndex]: s }));
                      }}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                        s <= active
                          ? 'bg-amber-100 dark:bg-amber-950/60 border border-amber-300 scale-105'
                          : 'opacity-25 hover:opacity-50'
                      }`}
                      title={`Set to ${s} spoons`}
                    >
                      <SpoonSticker className="w-5 h-5 sm:w-6 sm:h-6 object-contain" />
                    </button>
                  ))}
                </div>

                {/* Quick - / + Stepper */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => handleAdjustSpoons(e, slotIndex, -1, total)}
                    disabled={active <= 0}
                    className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-800 dark:text-white flex items-center justify-center disabled:opacity-40 cursor-pointer active:scale-95 transition"
                    title="Use 1 spoon"
                  >
                    <Minus className="w-4 h-4 stroke-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAdjustSpoons(e, slotIndex, 1, total)}
                    disabled={active >= total}
                    className="w-9 h-9 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center disabled:opacity-40 cursor-pointer active:scale-95 transition font-black"
                    title="Recover 1 spoon"
                  >
                    <Plus className="w-4 h-4 stroke-3" />
                  </button>
                </div>
              </div>

              <div className="w-full px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold text-[10px] flex items-center justify-between shrink-0">
                <span>{percent}% energy reserve</span>
                <span>Tap any spoon or + / - to track capacity</span>
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-5 gap-3.5">
              <SlotHeader
                icon={BatteryCharging}
                title={slot.customTitle || 'Spoon Theory Energy Budget'}
                badge={`${percent}% Capacity`}
                tone="amber"
              />

              <div className="my-auto flex flex-col items-center justify-center text-center py-2 w-full">
                {/* Visual Battery Bar */}
                <div className="w-full max-w-md bg-stone-200 dark:bg-slate-700 h-6 rounded-2xl p-1 relative flex items-center mb-3">
                  <div
                    style={{ width: `${percent}%` }}
                    className={`h-full rounded-xl transition-all duration-300 ${
                      active <= 1 ? 'bg-rose-500' : active <= 3 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-slate-900 dark:text-white drop-shadow-xs">
                    {active} of {total} Spoons Available
                  </span>
                </div>

                {/* Big Interactive Spoons Row */}
                <div className="flex items-center justify-center gap-3 my-3">
                  {Array.from({ length: total }, (_, i) => i + 1).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!interactive) return;
                        playChime('tap');
                        setSlotActiveSpoons((prev) => ({ ...prev, [slotIndex]: s }));
                      }}
                      className={`w-14 h-14 rounded-2xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
                        s <= active
                          ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 ring-2 ring-amber-300/40 scale-105 shadow-sm'
                          : 'bg-stone-100 dark:bg-slate-800 border-stone-200 dark:border-slate-700 opacity-30 hover:opacity-60'
                      }`}
                    >
                      <SpoonSticker className="w-8 h-8 object-contain" />
                      <span className="text-[10px] font-black text-slate-700 dark:text-slate-300">#{s}</span>
                    </button>
                  ))}
                </div>

                {/* Energy Guidance Text */}
                <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold max-w-sm mt-1">
                  {active <= 1
                    ? 'Sensory battery is critical. Time for low stimulation, dark room, or quiet time.'
                    : active <= 3
                    ? 'Moderate energy remaining. Pace yourself and avoid high sensory loads.'
                    : 'Energy is well-stocked! Ready for learning, socialization, and activities.'}
                </p>
              </div>

              {/* Adjust Bar */}
              <div className="flex items-center gap-2.5 w-full shrink-0">
                <button
                  type="button"
                  onClick={(e) => handleAdjustSpoons(e, slotIndex, -1, total)}
                  disabled={active <= 0}
                  className="flex-1 h-12 rounded-2xl bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-900 dark:text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer active:scale-95 transition"
                >
                  <Minus className="w-4 h-4 stroke-3" />
                  <span>Use 1 Spoon</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!interactive) return;
                    playChime('complete');
                    setSlotActiveSpoons((prev) => ({ ...prev, [slotIndex]: total }));
                  }}
                  className="h-12 px-4 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-black text-xs flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
                >
                  <span>Reset ({total})</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleAdjustSpoons(e, slotIndex, 1, total)}
                  disabled={active >= total}
                  className="flex-1 h-12 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer active:scale-95 transition"
                >
                  <Plus className="w-4 h-4 stroke-3" />
                  <span>Gain 1 Spoon</span>
                </button>
              </div>
            </div>
          );
        }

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
              <p className={`text-[10px] font-bold ${active <= 1 ? 'text-rose-600' : active <= 3 ? 'text-amber-600' : 'text-emerald-600'}`}>
                {active <= 1 ? 'Sensory Low' : active <= 3 ? 'Conserving' : 'Energy Good'}
              </p>
            </div>

            <div className="flex items-center gap-1 w-full shrink-0">
              <button
                type="button"
                onClick={(e) => handleAdjustSpoons(e, slotIndex, -1, total)}
                disabled={active <= 0}
                className="w-8 h-8 rounded-xl bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-800 dark:text-white flex items-center justify-center disabled:opacity-40 cursor-pointer active:scale-95 transition"
              >
                <Minus className="w-3.5 h-3.5 stroke-3" />
              </button>
              <div className="flex-1 h-8 px-2 rounded-xl bg-amber-500/15 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/60 flex items-center justify-center gap-1 text-amber-900 dark:text-amber-200 font-black text-xs truncate">
                <BatteryCharging className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="truncate">{active} / {total}</span>
              </div>
              <button
                type="button"
                onClick={(e) => handleAdjustSpoons(e, slotIndex, 1, total)}
                disabled={active >= total}
                className="w-8 h-8 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center disabled:opacity-40 cursor-pointer active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5 stroke-3" />
              </button>
            </div>
          </div>
        );
      }

      // MODULE #8: Mood & Emotion Check-in (Logs directly to caregiver daily file)
      case 'mood-checkin': {
        const loggedInfo = slotMoodLogs[slotIndex];
        const childName = getChildName();

        const moodOptions = [
          { id: 'happy', label: 'Happy', desc: 'Feeling Good', Icon: MoodHappySticker, color: 'hover:border-amber-400' },
          { id: 'calm', label: 'Calm', desc: 'Relaxed & Centered', Icon: MoodCalmSticker, color: 'hover:border-emerald-400' },
          { id: 'anxious', label: 'Anxious', desc: 'Overwhelmed', Icon: MoodUnsureSticker, color: 'hover:border-violet-400' },
          { id: 'tired', label: 'Tired', desc: 'Low Energy', Icon: MoodSleepySticker, color: 'hover:border-indigo-400' },
        ];

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3.5 gap-2">
              <SlotHeader
                icon={Heart}
                title={slot.customTitle || 'Mood Check-in'}
                badge={loggedInfo ? 'Logged' : 'Daily File'}
                tone="rose"
              />

              {/* 4 Moods in 1 horizontal row */}
              <div className="grid grid-cols-4 gap-2 w-full my-auto py-1">
                {moodOptions.map((opt) => {
                  const isSelected = loggedInfo?.mood === opt.id;
                  const Sticker = opt.Icon;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={(e) => handleMoodSelect(e, slotIndex, opt.id)}
                      className={`p-2 rounded-2xl border-2 transition-all flex flex-col items-center justify-center text-center gap-1 cursor-pointer group ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 ring-2 ring-amber-400/40 shadow-xs'
                          : `bg-white dark:bg-slate-800 border-stone-200/90 dark:border-slate-700 shadow-xs ${opt.color} active:scale-95`
                      }`}
                    >
                      <div className="w-8 h-8 shrink-0 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Sticker className="w-full h-full object-contain" />
                      </div>
                      <span className="text-xs font-black text-slate-900 dark:text-white leading-tight">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="w-full h-8 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between text-rose-900 dark:text-rose-200 font-bold text-[11px] truncate shrink-0">
                {loggedInfo ? (
                  <>
                    <span className="flex items-center gap-1.5 truncate text-emerald-700 dark:text-emerald-400">
                      <Check className="w-3.5 h-3.5 stroke-3 shrink-0" />
                      <span className="truncate">{loggedInfo.text}</span>
                    </span>
                    <span className="text-[10px] text-slate-500">Saved to Caregiver File</span>
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-1.5 truncate">
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-current shrink-0" />
                      <span className="truncate">Tap any mood to record {childName}&apos;s feeling</span>
                    </span>
                    <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">1-Tap Log</span>
                  </>
                )}
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-5 gap-3.5">
              <SlotHeader
                icon={Heart}
                title={slot.customTitle || 'Sensory & Mood Check-in'}
                badge={loggedInfo ? 'Logged to Daily File' : 'Daily Record'}
                tone="rose"
              />

              <div className="text-center my-1">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  How is {childName} feeling right now?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
                  1-tap logs timestamped emotional state directly to the Caregiver & Therapist Daily File
                </p>
              </div>

              {/* 4 Large Expressive Cards in 2x2 Grid */}
              <div className="grid grid-cols-2 gap-3.5 w-full my-auto">
                {moodOptions.map((opt) => {
                  const isSelected = loggedInfo?.mood === opt.id;
                  const Sticker = opt.Icon;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={(e) => handleMoodSelect(e, slotIndex, opt.id)}
                      className={`p-4 rounded-3xl border-2 transition-all flex flex-col items-center justify-center text-center gap-2 cursor-pointer group ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 ring-4 ring-amber-400/30 shadow-md scale-[1.02]'
                          : `bg-white dark:bg-slate-800 border-stone-200 dark:border-slate-700 shadow-sm ${opt.color} hover:scale-[1.02] active:scale-95`
                      }`}
                    >
                      <div className="w-16 h-16 shrink-0 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Sticker className="w-full h-full object-contain" />
                      </div>
                      <div>
                        <span className="text-sm font-black text-slate-900 dark:text-white block">
                          {opt.label}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold block mt-0.5">
                          {opt.desc}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="w-full h-11 px-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between text-rose-900 dark:text-rose-200 font-bold text-xs shrink-0">
                {loggedInfo ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 stroke-3" />
                      <span className="font-black text-emerald-700 dark:text-emerald-400">{loggedInfo.text}</span>
                    </div>
                    <span className="text-[11px] text-slate-500">Caregiver Synced ✓</span>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-500 fill-current" />
                      <span>Ready for check-in</span>
                    </div>
                    <span className="text-[11px] text-rose-600 dark:text-rose-400 font-black">Syncs with Caregiver Hub</span>
                  </>
                )}
              </div>
            </div>
          );
        }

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

      // MODULE #9: Instant Haptic Fidget (Bubble Silicone Pop)
      case 'haptic-fidget': {
        const poppedSet = slotFidgets[slotIndex] || new Set();

        if (variant === 'wide') {
          const totalBubbles = 6;
          const poppedCount = poppedSet.size;
          const allPopped = poppedCount >= totalBubbles;

          return (
            <div className="w-full h-full flex flex-col justify-between p-3.5 gap-2">
              <SlotHeader
                icon={CircleDot}
                title={slot.customTitle || 'Bubble Pop Strip'}
                badge={`${poppedCount}/${totalBubbles} Popped`}
                tone="sky"
              />

              {/* 6 bubbles in a horizontal strip */}
              <div className="grid grid-cols-6 gap-2 w-full my-auto items-center justify-center py-1">
                {[0, 1, 2, 3, 4, 5].map((bubbleIdx) => {
                  const isPopped = poppedSet.has(bubbleIdx);

                  return (
                    <button
                      key={bubbleIdx}
                      type="button"
                      onClick={(e) => handleFidgetPop(e, slotIndex, bubbleIdx, totalBubbles)}
                      className={`aspect-square w-12 h-12 mx-auto rounded-full transition-all flex items-center justify-center cursor-pointer ${
                        isPopped
                          ? 'bg-sky-600 dark:bg-sky-700 shadow-inner ring-2 ring-sky-300/40 border border-sky-700 scale-95'
                          : 'bg-linear-to-b from-sky-200 to-sky-300 dark:from-slate-700 dark:to-slate-800 shadow-md border-2 border-sky-100 dark:border-slate-600 hover:scale-105 active:scale-90'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full border flex items-center justify-center transition-transform ${
                          isPopped
                            ? 'border-sky-300/50 bg-sky-700 scale-90'
                            : 'border-white/60 bg-sky-100/40'
                        }`}
                      >
                        <CircleDot className={`w-4 h-4 ${isPopped ? 'text-sky-200' : 'text-sky-600 dark:text-sky-300'}`} />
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
                  <span>All 6 Popped! Tap to Reset</span>
                </button>
              ) : (
                <div className="w-full h-8 px-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 flex items-center justify-between text-sky-800 dark:text-sky-300 font-bold text-[11px] shrink-0">
                  <span>{totalBubbles - poppedCount} bubbles remaining to pop</span>
                  <span>Tactile haptic silicone</span>
                </div>
              )}
            </div>
          );
        }

        if (variant === 'full-large') {
          const totalBubbles = 9;
          const poppedCount = poppedSet.size;
          const allPopped = poppedCount >= totalBubbles;

          return (
            <div className="w-full h-full flex flex-col justify-between p-5 gap-3.5">
              <SlotHeader
                icon={CircleDot}
                title={slot.customTitle || 'Silicone Sensory Pop Pad'}
                badge={`${poppedCount}/${totalBubbles} Popped`}
                tone="sky"
              />

              {/* 3x3 Grid of 9 Tactile Silicone Bubbles */}
              <div className="grid grid-cols-3 gap-3.5 my-auto max-w-xs mx-auto w-full items-center justify-center py-2">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((bubbleIdx) => {
                  const isPopped = poppedSet.has(bubbleIdx);

                  return (
                    <button
                      key={bubbleIdx}
                      type="button"
                      onClick={(e) => handleFidgetPop(e, slotIndex, bubbleIdx, totalBubbles)}
                      className={`aspect-square w-16 h-16 sm:w-18 sm:h-18 mx-auto rounded-full transition-all flex items-center justify-center cursor-pointer ${
                        isPopped
                          ? 'bg-sky-600 dark:bg-sky-700 shadow-inner ring-4 ring-sky-300/40 border-2 border-sky-700 scale-95'
                          : 'bg-linear-to-b from-sky-200 to-sky-300 dark:from-slate-700 dark:to-slate-800 shadow-lg border-2 border-sky-100 dark:border-slate-600 hover:scale-105 active:scale-90'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center transition-transform ${
                          isPopped
                            ? 'border-sky-300/50 bg-sky-700 scale-90'
                            : 'border-white/70 bg-sky-100/50'
                        }`}
                      >
                        <CircleDot className={`w-5 h-5 ${isPopped ? 'text-sky-200' : 'text-sky-600 dark:text-sky-300'}`} />
                      </div>
                    </button>
                  );
                })}
              </div>

              {allPopped ? (
                <button
                  type="button"
                  onClick={(e) => handleResetFidget(e, slotIndex)}
                  className="w-full h-12 px-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>All 9 Popped! Tap to Reset Fidget Pad</span>
                </button>
              ) : (
                <div className="w-full h-12 px-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 flex items-center justify-between text-sky-800 dark:text-sky-300 font-bold text-xs shrink-0">
                  <span>{totalBubbles - poppedCount} bubbles remaining</span>
                  <span>Pop all 9 bubbles for calming satisfaction</span>
                </div>
              )}
            </div>
          );
        }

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
                    onClick={(e) => handleFidgetPop(e, slotIndex, bubbleIdx, 4)}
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

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3.5 gap-2">
              <SlotHeader
                icon={Clock}
                title={slot.customTitle || 'Visual Timer'}
                badge={`${timerMins}m Disk`}
                tone="amber"
                deepLink={{ label: 'Timer', target: 'pie-timer', icon: 'maximize' }}
                onDeepLink={handleDeepLink}
              />

              <div className="flex items-center justify-between gap-4 my-auto w-full">
                {/* Visual Disk */}
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-xs -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="#FAF7EE" stroke="#E2E8F0" strokeWidth="4" />
                    {wedgePath && <path d={wedgePath} fill="#F59E0B" className="transition-all duration-300" />}
                    <circle cx="50" cy="50" r="6" fill="#78350F" />
                  </svg>
                  <span className="absolute text-xs font-black text-slate-900 dark:text-white bg-white/90 dark:bg-slate-900/90 px-1.5 py-0.5 rounded shadow-2xs">
                    {timeDisplay}
                  </span>
                </div>

                {/* Status + Steppers */}
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                    {timerState.running ? 'Counting Down...' : 'Timer Paused'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mt-0.5">
                    {timeDisplay} remaining ({Math.round(fraction * 100)}%)
                  </p>

                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={(e) => handleAdjustTimer(e, slotIndex, -60)}
                      className="px-2 py-1 rounded-lg bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-800 dark:text-white text-xs font-bold cursor-pointer active:scale-95"
                    >
                      -1m
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleAdjustTimer(e, slotIndex, 60)}
                      className="px-2 py-1 rounded-lg bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-800 dark:text-white text-xs font-bold cursor-pointer active:scale-95"
                    >
                      +1m
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleResetTimer(e, slotIndex, timerMins)}
                      className="p-1 rounded-lg bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-800 dark:text-white cursor-pointer active:scale-95"
                      title="Reset timer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Big Start / Pause button */}
                <button
                  type="button"
                  onClick={(e) => handleToggleTimer(e, slotIndex, timerMins)}
                  className="h-11 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition cursor-pointer shrink-0"
                >
                  {timerState.running ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>{timerState.secondsLeft < timerState.total ? 'Resume' : 'Start'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="w-full px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold text-[10px] flex items-center justify-between shrink-0">
                <span>Visual shrinking wedge indicates passage of time</span>
                <span>Pre-reader friendly</span>
              </div>
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-5 gap-3.5">
              <SlotHeader
                icon={Clock}
                title={slot.customTitle || 'Visual Countdown Timer'}
                badge={`${timerMins}m Disk`}
                tone="amber"
                deepLink={{ label: 'Full Timer', target: 'pie-timer', icon: 'maximize' }}
                onDeepLink={handleDeepLink}
              />

              <div className="my-auto flex flex-col items-center justify-center text-center py-2">
                <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center mb-3">
                  <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="#FAF7EE" stroke="#E2E8F0" strokeWidth="4" />
                    {wedgePath && <path d={wedgePath} fill="#F59E0B" className="transition-all duration-300" />}
                    <circle cx="50" cy="50" r="6" fill="#78350F" />
                  </svg>
                  <div className="absolute flex flex-col items-center bg-white/95 dark:bg-slate-900/95 px-3 py-1.5 rounded-2xl shadow-sm border border-stone-200 dark:border-slate-700">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-mono">
                      {timeDisplay}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      {timerState.running ? 'Running' : 'Paused'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">
                  {Math.round(fraction * 100)}% of time remaining • Colored wedge shrinks smoothly
                </p>
              </div>

              {/* Large Control Bar */}
              <div className="flex items-center gap-2.5 w-full shrink-0">
                <button
                  type="button"
                  onClick={(e) => handleAdjustTimer(e, slotIndex, -60)}
                  className="h-12 px-3.5 rounded-2xl bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-900 dark:text-white font-black text-xs sm:text-sm active:scale-95 transition cursor-pointer"
                >
                  -1 min
                </button>

                <button
                  type="button"
                  onClick={(e) => handleToggleTimer(e, slotIndex, timerMins)}
                  className="flex-1 h-12 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
                >
                  {timerState.running ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>Pause Timer</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>{timerState.secondsLeft < timerState.total ? 'Resume Timer' : 'Start Timer'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => handleAdjustTimer(e, slotIndex, 60)}
                  className="h-12 px-3.5 rounded-2xl bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-900 dark:text-white font-black text-xs sm:text-sm active:scale-95 transition cursor-pointer"
                >
                  +1 min
                </button>

                <button
                  type="button"
                  onClick={(e) => handleResetTimer(e, slotIndex, timerMins)}
                  className="h-12 w-12 rounded-2xl bg-stone-100 dark:bg-slate-700 hover:bg-stone-200 text-slate-900 dark:text-white flex items-center justify-center active:scale-95 transition cursor-pointer"
                  title="Reset to full"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        }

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
                  <circle cx="50" cy="50" r="42" fill="#FAF7EE" stroke="#E2E8F0" strokeWidth="4" />
                  {wedgePath && <path d={wedgePath} fill="#F59E0B" className="transition-all duration-300" />}
                  <circle cx="50" cy="50" r="6" fill="#78350F" />
                </svg>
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

      // MODULE #11: Caregiver Communication & Quick Alerts
      case 'caregiver-comm': {
        const notice = slotCommNotice[slotIndex];

        const handleSendQuickMsg = async (e: React.MouseEvent, text: string, label: string) => {
          e.stopPropagation();
          playChime('tap');
          const code = getPairingCode();
          const childName = getChildName();
          await sendCaregiverMessage(code, text, childName, '💬');
          setSlotCommNotice((prev) => ({ ...prev, [slotIndex]: `${label} Sent!` }));
          setTimeout(() => {
            setSlotCommNotice((prev) => ({ ...prev, [slotIndex]: null }));
          }, 2500);
        };

        const handleSendHelp = async (e: React.MouseEvent) => {
          e.stopPropagation();
          playChime('alert');
          await sendCaregiverAlert({
            childName: getChildName(),
            emotion: 'need_help',
            label: 'Need Help',
            emoji: 'sos',
            note: 'Emergency alert from device widget',
          });
          setSlotCommNotice((prev) => ({ ...prev, [slotIndex]: 'SOS Alert Sent!' }));
          setTimeout(() => {
            setSlotCommNotice((prev) => ({ ...prev, [slotIndex]: null }));
          }, 3000);
        };

        if (variant === 'wide') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-3.5 gap-2">
              <SlotHeader
                icon={Heart}
                title={slot.customTitle || 'Support Hub'}
                badge="Caregiver"
                tone="rose"
                deepLink={{ label: 'Alerts', target: 'about-me', icon: 'maximize' }}
                onDeepLink={handleDeepLink}
              />

              <div className="grid grid-cols-3 gap-2 my-auto w-full">
                <button
                  type="button"
                  onClick={handleSendHelp}
                  className="py-2.5 px-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-black text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition cursor-pointer shadow-2xs"
                >
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>I Need Help</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleSendQuickMsg(e, 'I need a sensory break.', 'Break')}
                  className="py-2.5 px-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-black text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition cursor-pointer shadow-2xs"
                >
                  <Wind className="w-4 h-4 text-purple-600" />
                  <span>Need Break</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleSendQuickMsg(e, 'Thinking of you! ❤️', 'Love')}
                  className="py-2.5 px-2 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-300 dark:border-pink-800 text-pink-700 dark:text-pink-300 font-black text-xs flex flex-col items-center justify-center gap-1 active:scale-95 transition cursor-pointer shadow-2xs"
                >
                  <Heart className="w-4 h-4 text-pink-600" />
                  <span>Love You</span>
                </button>
              </div>

              {notice ? (
                <div className="w-full py-1 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-black text-[11px] flex items-center justify-center gap-1.5 shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  <span>{notice}</span>
                </div>
              ) : (
                <div className="w-full px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 font-bold text-[10px] flex items-center justify-between shrink-0">
                  <span>1-tap instant messages to Support Hub</span>
                  <span>Connected</span>
                </div>
              )}
            </div>
          );
        }

        if (variant === 'full-large') {
          return (
            <div className="w-full h-full flex flex-col justify-between p-5 gap-3.5">
              <SlotHeader
                icon={Heart}
                title={slot.customTitle || 'Support Hub Communication'}
                badge="Connected"
                tone="rose"
                deepLink={{ label: 'Full Hub', target: 'about-me', icon: 'maximize' }}
                onDeepLink={handleDeepLink}
              />

              <div className="my-auto flex flex-col items-center justify-center text-center py-2 max-w-sm mx-auto w-full gap-3">
                <div className="w-16 h-16 rounded-3xl bg-rose-500/15 dark:bg-rose-400/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-md">
                  <MessageSquare className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900 dark:text-white">Direct Caregiver Chat & Alerts</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Send 1-tap alerts and status check-ins directly to the caregiver dashboard.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 w-full mt-1">
                  <button
                    type="button"
                    onClick={handleSendHelp}
                    className="py-3 px-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
                  >
                    <ShieldAlert className="w-4 h-4" />
                    <span>Send Help SOS</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleSendQuickMsg(e, 'Thinking of you! ❤️', 'Love')}
                    className="py-3 px-3 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
                  >
                    <Heart className="w-4 h-4" />
                    <span>Send Love Note</span>
                  </button>
                </div>
              </div>

              {notice && (
                <div className="w-full py-1.5 px-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-black text-xs flex items-center justify-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>{notice}</span>
                </div>
              )}
            </div>
          );
        }

        return (
          <div className="w-full h-full flex flex-col justify-between p-3 gap-2">
            <SlotHeader
              icon={Heart}
              title={slot.customTitle || 'Caregiver'}
              badge="Support"
              tone="rose"
            />

            <div className="flex flex-col items-center justify-center text-center my-auto py-1 gap-1.5">
              <button
                type="button"
                onClick={handleSendHelp}
                className="w-full py-2 px-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer shadow-xs"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Help SOS</span>
              </button>

              <button
                type="button"
                onClick={(e) => handleSendQuickMsg(e, 'I need a sensory break.', 'Break')}
                className="w-full py-2 px-2.5 rounded-xl bg-purple-100 dark:bg-purple-950/50 hover:bg-purple-200 text-purple-900 dark:text-purple-200 border border-purple-200 dark:border-purple-800 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer shadow-2xs"
              >
                <Wind className="w-3.5 h-3.5 text-purple-600" />
                <span>Need Break</span>
              </button>
            </div>

            {notice ? (
              <div className="w-full py-1 px-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-black text-[10px] flex items-center justify-center gap-1">
                <Check className="w-3 h-3" />
                <span>{notice}</span>
              </div>
            ) : (
              <div className="text-[10px] text-center text-slate-500 font-bold">1-tap contact</div>
            )}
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

  // Dynamic slot count handling:
  // If user only chose 1 feature in 4x2 or 4x4 or tablet_xl, it fills 100% of the widget!
  // Same for 2 or 3 in 4x4: 2 features fill 50/50, 3 features fill 2x2 with slot 0 spanning row 1.
  const slotCount = widget.slots.length;

  const getSlotLayoutVariant = (index: number): SlotLayoutVariant => {
    if (widget.size === 'large') {
      if (slotCount <= 1) return 'full-large';
      if (slotCount === 2) return 'wide';
      if (slotCount === 3) return index === 0 ? 'wide' : 'standard';
      return 'standard';
    }
    if (widget.size === 'medium') {
      if (slotCount <= 1) return 'wide';
      return 'standard';
    }
    if (widget.size === 'tablet_xl') {
      if (slotCount <= 1) return 'wide';
      if (slotCount === 2) return 'wide';
      return 'standard';
    }
    return 'standard';
  };

  // Layout sizing containers
  const getContainerClasses = () => {
    const themeClass = getContainerThemeClasses();
    switch (widget.size) {
      case 'small':
        return `w-full max-w-[280px] aspect-square rounded-[2rem] p-3 sm:p-3.5 shadow-lg border-2 ${themeClass} flex flex-col items-center justify-center`;

      case 'medium': {
        // Medium 4x2: If 1 feature, single flex-col container fills 100% of 4x2
        if (slotCount <= 1) {
          return `w-full max-w-[580px] rounded-[2rem] p-3 sm:p-3.5 shadow-lg border-2 ${themeClass} flex flex-col`;
        }
        return `w-full max-w-[580px] rounded-[2rem] p-3 sm:p-3.5 shadow-lg border-2 ${themeClass} grid grid-cols-1 min-[480px]:grid-cols-2 gap-2.5 sm:gap-3`;
      }

      case 'large': {
        // Large 4x4:
        // 1 feature: single flex-col container filling the entire square!
        if (slotCount <= 1) {
          return `w-full max-w-[560px] aspect-square rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} flex flex-col`;
        }
        // 2 features: 2 stacked rows (each 4x2 wide banner) filling the square!
        if (slotCount === 2) {
          return `w-full max-w-[560px] aspect-square rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-1 grid-rows-2 gap-2.5 sm:gap-3`;
        }
        // 3 features: 2x2 grid where slot 0 spans top row (col-span-2), slots 1 & 2 fill bottom row
        if (slotCount === 3) {
          return `w-full max-w-[560px] aspect-square rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-3`;
        }
        // 4+ features: standard 2x2 grid
        return `w-full max-w-[560px] aspect-square rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-3`;
      }

      case 'tablet_xl': {
        if (slotCount <= 1) {
          return `w-full max-w-5xl rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} flex flex-col`;
        }
        if (slotCount === 2) {
          return `w-full max-w-5xl rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-1 min-[540px]:grid-cols-2 gap-2.5 sm:gap-3`;
        }
        if (slotCount === 3) {
          return `w-full max-w-5xl rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-1 min-[540px]:grid-cols-3 gap-2.5 sm:gap-3`;
        }
        return `w-full max-w-5xl rounded-[2.25rem] p-3 sm:p-4 shadow-lg border-2 ${themeClass} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3`;
      }
    }
  };

  return (
    <div className={`relative ${getContainerClasses()} ${className}`}>
      {widget.slots.length === 0 ? (
        <div className="w-full h-full min-h-[178px] rounded-2xl bg-white/95 dark:bg-slate-800/95 border-2 border-dashed border-stone-300 dark:border-slate-700 flex flex-col items-center justify-center p-4 text-center">
          <Plus className="w-8 h-8 text-stone-400 mb-2" />
          <span className="text-xs font-bold text-stone-500">No features selected yet</span>
        </div>
      ) : (
        widget.slots.map((slot, index) => {
          const isSelected = activeSlotIndex === index;
          const variant = getSlotLayoutVariant(index);

          let spanClasses = 'w-full h-full';
          if (widget.size === 'large') {
            if (slotCount <= 1) {
              spanClasses += ' flex-1';
            } else if (slotCount === 2) {
              spanClasses += ' h-full';
            } else if (slotCount === 3) {
              if (index === 0) {
                spanClasses += ' col-span-2 row-span-1';
              } else {
                spanClasses += ' col-span-1 row-span-1';
              }
            } else {
              spanClasses += ' col-span-1 row-span-1';
            }
          } else if (widget.size === 'medium' && slotCount <= 1) {
            spanClasses += ' flex-1';
          } else if (widget.size === 'tablet_xl' && slotCount <= 1) {
            spanClasses += ' flex-1';
          }

          const selectionClasses = isSelected
            ? 'border-amber-500 ring-4 ring-amber-400/30 shadow-md'
            : 'border-stone-200/80 dark:border-slate-700 hover:border-amber-300';

          const interactiveClasses = onSlotClick ? 'cursor-pointer hover:scale-[1.005]' : '';

          return (
            <div
              key={slot.slotId || index}
              onClick={() => onSlotClick && onSlotClick(index)}
              className={`${spanClasses} rounded-2xl bg-white/95 dark:bg-slate-800/95 border-2 transition-all relative overflow-hidden flex flex-col justify-between min-h-[178px] ${selectionClasses} ${interactiveClasses}`}
            >
              {renderSlotContent(slot, index, variant)}
            </div>
          );
        })
      )}
    </div>
  );
};
