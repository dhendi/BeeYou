import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { RoutineStickerIcon } from './icons/JournalStickers';
import { playChime, speakText } from '../utils/audio';
import { t } from '../services/translator';
import { Routine } from '../types';
import { Play, Clock, Check, X, Bell } from 'lucide-react';

interface ActiveReminder {
  routine: Routine;
  formattedTime: string;
  snoozedUntil?: number;
}

export const RoutineReminderBanner: React.FC = () => {
  const { routines, activeTheme, setChildView, isSafeModeActive } = useApp();
  const [activeReminder, setActiveReminder] = useState<ActiveReminder | null>(null);
  const dismissedKeysRef = useRef<Set<string>>(new Set());

  // Mascot name based on theme
  const mascotName =
    activeTheme?.mascotName ||
    (activeTheme?.category === 'turtle'
      ? 'Shelly the Wise Turtle'
      : activeTheme?.category === 'dinosaur'
        ? 'Rex the T-Rex'
        : activeTheme?.category === 'frog'
          ? 'Hoppy the Tree Frog'
          : activeTheme?.category === 'space'
            ? 'Orion the Astro-Pup'
            : activeTheme?.category === 'train'
              ? 'Conductor Leo'
              : activeTheme?.category === 'ocean'
                ? 'Splash the Dolphin'
                : activeTheme?.category === 'fantasy'
                  ? 'Stardust Unicorn'
                  : activeTheme?.category === 'racing'
                    ? 'Turbo Racer'
                    : 'Honey Bee');

  // Monitor routine scheduled times every 10 seconds
  useEffect(() => {
    if (isSafeModeActive) return;

    const checkReminders = () => {
      const now = new Date();
      const currentDay = now.getDay();
      const hours = now.getHours();
      const minutes = now.getMinutes();

      // If there is currently a snoozed reminder that is due
      if (activeReminder?.snoozedUntil && Date.now() >= activeReminder.snoozedUntil) {
        // Trigger snoozed reminder
        setActiveReminder((prev) => (prev ? { ...prev, snoozedUntil: undefined } : null));
        playChime('alert');
        return;
      }

      if (activeReminder) return; // Banner already active

      routines.forEach((routine) => {
        if (!routine.time) return;

        // Check assigned days (default to all days if omitted)
        const days = routine.assignedDays || [0, 1, 2, 3, 4, 5, 6];
        if (!days.includes(currentDay)) return;

        // Parse routine time (supports '07:30', '7:30', '7:30 AM', '19:30')
        const rawTime = routine.time.trim();
        let targetHours = -1;
        let targetMinutes = -1;

        const ampmMatch = rawTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (ampmMatch) {
          let h = parseInt(ampmMatch[1], 10);
          const m = parseInt(ampmMatch[2], 10);
          const meridiem = ampmMatch[3]?.toUpperCase();

          if (meridiem === 'PM' && h < 12) h += 12;
          if (meridiem === 'AM' && h === 12) h = 0;

          targetHours = h;
          targetMinutes = m;
        }

        if (targetHours === hours && targetMinutes === minutes) {
          const reminderKey = `${routine.id}-${now.toDateString()}-${hours}:${minutes}`;
          if (!dismissedKeysRef.current.has(reminderKey)) {
            dismissedKeysRef.current.add(reminderKey);
            setActiveReminder({
              routine,
              formattedTime: routine.time,
            });
            playChime('alert');
          }
        }
      });
    };

    const interval = setInterval(checkReminders, 10000);
    checkReminders();

    return () => clearInterval(interval);
  }, [routines, activeReminder, isSafeModeActive]);

  if (!activeReminder) return null;

  const { routine, formattedTime } = activeReminder;

  const handleStartRoutine = () => {
    playChime('tap');
    try {
      sessionStorage.setItem('beeyou_selected_routine_id', routine.id);
      window.dispatchEvent(new CustomEvent('beeyou_select_routine', { detail: { routineId: routine.id } }));
    } catch {}
    setChildView('my-routine');
    setActiveReminder(null);
  };

  const handleSnooze = () => {
    playChime('tap');
    // Snooze for 5 minutes
    setActiveReminder((prev) => (prev ? { ...prev, snoozedUntil: Date.now() + 5 * 60 * 1000 } : null));
  };

  const handleDone = () => {
    playChime('complete');
    setActiveReminder(null);
  };

  const handleDismiss = () => {
    playChime('tap');
    setActiveReminder(null);
  };

  // If currently snoozed, hide UI until time is up
  if (activeReminder.snoozedUntil && Date.now() < activeReminder.snoozedUntil) {
    return null;
  }

  return (
    <aside 
      aria-label="Routine Reminder"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg animate-in slide-in-from-top duration-300 pointer-events-auto"
    >
      <div className="bg-[#FFFDF7] dark:bg-slate-900 border-3 border-amber-300 dark:border-amber-700/80 rounded-3xl p-3.5 shadow-xl shadow-amber-950/15 backdrop-blur-md flex flex-col gap-2.5">
        {/* Header row: Mascot & Routine Title */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/80 p-1 flex items-center justify-center shrink-0 border border-amber-200 dark:border-amber-800 shadow-2xs">
              <RoutineStickerIcon emoji={routine.emoji} title={routine.title} size={40} className="w-10 h-10 object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-800/80 text-amber-900 dark:text-amber-100">
                  {mascotName}
                </span>
                <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  {formattedTime}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100 truncate leading-tight mt-0.5">
                {routine.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss reminder"
            className="w-8 h-8 rounded-full bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 flex items-center justify-center text-stone-500 cursor-pointer active:scale-95 transition-all shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1-Tap Action Buttons */}
        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-amber-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleStartRoutine}
            className="py-2 px-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer active:scale-95 transition-all"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{t('Start')}</span>
          </button>

          <button
            type="button"
            onClick={handleSnooze}
            className="py-2 px-2 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-100 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
          >
            <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span>{t('5m Snooze')}</span>
          </button>

          <button
            type="button"
            onClick={handleDone}
            className="py-2 px-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-900 dark:text-emerald-100 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
          >
            <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>{t('Done')}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
