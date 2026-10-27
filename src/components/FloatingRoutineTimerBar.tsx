import React from 'react';
import { useApp } from '../context/AppContext';
import { Play, Pause, ChevronRight, Check, X, Clock } from 'lucide-react';
import { RoutineStickerIcon } from './icons/JournalStickers';
import { t } from '../services/translator';
import { playChime } from '../utils/audio';

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export const FloatingRoutineTimerBar: React.FC = () => {
  const {
    activeRoutineTimer,
    routines,
    childView,
    setChildView,
    toggleRoutineTimerPlayPause,
    advanceRoutineTimerStep,
    startRoutineTimerWhenReady,
    stopRoutineTimer,
    activeTheme,
  } = useApp();

  // Hide if no timer is active, or if user is already viewing the routine / schedule page
  if (!activeRoutineTimer || childView === 'my-routine' || childView === 'my-day') {
    return null;
  }

  const routine = routines.find((r) => r.id === activeRoutineTimer.routineId);
  if (!routine) return null;

  const currentStep = routine.steps[activeRoutineTimer.stepIndex] || routine.steps[0];
  const isRunning = activeRoutineTimer.isRunning;
  const isWaiting = activeRoutineTimer.isWaitingForNext;
  const secondsLeft = activeRoutineTimer.secondsLeft;

  const handleOpenRoutine = () => {
    playChime('tap');
    setChildView('my-routine');
  };

  return (
    <div
      role="region"
      aria-label="Active Routine Timer"
      className="fixed bottom-[max(5.875rem,calc(env(safe-area-inset-bottom,0px)+4.75rem))] left-2.5 right-2.5 sm:left-auto sm:right-4 sm:max-w-md z-40 bg-[#FCF9F2] dark:bg-stone-900 border-2 border-amber-400 dark:border-amber-600 rounded-2xl sm:rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.18)] p-2 sm:p-3 flex items-center justify-between gap-1.5 sm:gap-2.5 animate-in slide-in-from-bottom-2 duration-200 select-none"
    >
      {/* Clickable Area to Return to Routine */}
      <div
        onClick={handleOpenRoutine}
        className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 overflow-hidden cursor-pointer group"
        title={t('Return to routine schedule')}
      >
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 flex items-center justify-center shrink-0 p-1">
          <RoutineStickerIcon
            emoji={currentStep?.emoji || routine.emoji}
            title={currentStep?.title || routine.title}
            size={28}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 truncate">
              {routine.title}
            </span>
            <span className="text-[10px] text-stone-400">·</span>
            <span className="text-[10px] font-semibold text-stone-500 truncate">
              Step {activeRoutineTimer.stepIndex + 1}/{routine.steps.length}
            </span>
          </div>

          <div className="font-black text-xs sm:text-sm text-stone-800 dark:text-stone-100 truncate flex items-center gap-1.5">
            {isWaiting ? (
              <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-bold">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                {t('Ready for next step')}
              </span>
            ) : (
              <span>{currentStep?.title || t('Current step')}</span>
            )}
          </div>
        </div>
      </div>

      {/* Timer Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Countdown display */}
        <div
          onClick={handleOpenRoutine}
          className={`px-2 sm:px-2.5 py-1 rounded-xl text-[11px] sm:text-sm font-black font-mono tracking-tight flex items-center gap-1 cursor-pointer ${
            isWaiting
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
              : secondsLeft <= 30
              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-300 dark:border-rose-700 animate-pulse'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700'
          }`}
          title={t('Remaining time')}
        >
          <Clock className="w-3 h-3 text-stone-500" />
          <span>{formatSeconds(secondsLeft)}</span>
        </div>

        {/* Play/Pause or Next Button */}
        {isWaiting ? (
          <button
            type="button"
            onClick={startRoutineTimerWhenReady}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
            title={t('Start next step')}
            aria-label={t('Start next step')}
          >
            <Play className="w-4 h-4 fill-white ml-0.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleRoutineTimerPlayPause}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 ${
              isRunning
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-stone-800 hover:bg-stone-900 text-white'
            }`}
            title={isRunning ? t('Pause timer') : t('Resume timer')}
            aria-label={isRunning ? t('Pause timer') : t('Resume timer')}
          >
            {isRunning ? (
              <Pause className="w-3.5 h-3.5 fill-white" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
            )}
          </button>
        )}

        {/* Advance step button */}
        <button
          type="button"
          onClick={() => advanceRoutineTimerStep(true)}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-stone-200 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 active:scale-95 text-stone-700 dark:text-stone-300 flex items-center justify-center transition-all cursor-pointer"
          title={t('Mark step done and advance')}
          aria-label={t('Mark step done and advance')}
        >
          <Check className="w-4 h-4" />
        </button>

        {/* Dismiss / Close button */}
        <button
          type="button"
          onClick={stopRoutineTimer}
          className="w-7 h-7 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 flex items-center justify-center transition-all cursor-pointer"
          title={t('Close routine timer')}
          aria-label={t('Close routine timer')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
