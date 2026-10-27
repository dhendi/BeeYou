import React from 'react';
import { useApp } from '../context/AppContext';
import { Play, Pause, X, Check, Clock, BellOff } from 'lucide-react';
import { t } from '../services/translator';
import { playChime } from '../utils/audio';

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export const FloatingVisualTimerBar: React.FC = () => {
  const {
    activeVisualTimer,
    showPieTimerModal,
    setShowPieTimerModal,
    showCopingToolkit,
    copingToolkitTab,
    pauseVisualTimer,
    resumeVisualTimer,
    clearVisualTimer,
    stopVisualTimerAlarm,
    activeRoutineTimer,
    childView,
  } = useApp();

  // Hide if no visual timer is active
  if (!activeVisualTimer) return null;

  // Hide if user is currently looking directly at the full timer
  if (showPieTimerModal || (showCopingToolkit && copingToolkitTab === 'timer')) {
    return null;
  }

  const isRoutineTimerVisible = !!activeRoutineTimer && childView !== 'my-routine' && childView !== 'my-day';
  const bottomPositionClass = isRoutineTimerVisible
    ? 'bottom-[calc(env(safe-area-inset-bottom,0px)+9.5rem)]'
    : 'bottom-[calc(env(safe-area-inset-bottom,0px)+4.75rem)]';

  const { totalSeconds, secondsLeft, isRunning, isFinished, source, label } = activeVisualTimer;
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;

  // Circular ring geometry (viewBox 36x36)
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);

  const getRingColor = () => {
    if (isFinished) return '#10b981'; // Emerald
    if (pct > 0.5) return '#059669'; // Emerald
    if (pct > 0.2) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
  };

  const handleOpenFullTimer = () => {
    playChime('tap');
    setShowPieTimerModal(true);
  };

  return (
    <div
      role="region"
      aria-label={label || t('Active Visual Countdown Timer')}
      className={`fixed ${bottomPositionClass} left-2 right-2 sm:left-auto sm:right-4 sm:w-84 z-40 bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-300 dark:border-amber-700/80 rounded-2xl sm:rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.16)] p-2.5 sm:p-3 flex items-center justify-between gap-2.5 animate-in slide-in-from-bottom-2 duration-200 select-none`}
    >
      {/* Clickable Area to Open Full Visual Clock */}
      <div
        onClick={handleOpenFullTimer}
        className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer group"
        title={t('Open full visual timer')}
      >
        {/* Animated Dial Icon */}
        <div className="relative w-10 h-10 rounded-xl bg-amber-100/90 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 flex items-center justify-center shrink-0">
          <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="3.2"
              className="opacity-40"
            />
            <circle
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke={getRingColor()}
              strokeWidth="3.2"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            {isFinished ? (
              <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
            ) : (
              <Clock className="w-3.5 h-3.5 text-amber-900 dark:text-amber-200" />
            )}
          </div>
        </div>

        {/* Text Details */}
        <div className="min-w-0 flex-1">
          <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 truncate">
            {label || (source === 'break' ? t('Break Timer') : t('Pie Clock'))}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            {isFinished ? (
              <span className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400 animate-pulse">
                {t('Time is up!')}
              </span>
            ) : (
              <span
                className={`text-sm sm:text-base font-black font-mono tracking-tight ${
                  secondsLeft <= 30
                    ? 'text-rose-600 dark:text-rose-400 animate-pulse'
                    : 'text-stone-900 dark:text-stone-100'
                }`}
              >
                {formatSeconds(secondsLeft)}
              </span>
            )}
            {!isRunning && !isFinished && (
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                {t('Paused')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Quick Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {isFinished && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              stopVisualTimerAlarm();
            }}
            aria-label={t('Stop Alarm')}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 active:scale-95 text-white font-black text-xs shadow-md flex items-center gap-1.5 animate-pulse cursor-pointer border border-rose-400"
          >
            <BellOff className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{t('Stop')}</span>
          </button>
        )}

        {!isFinished && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isRunning) {
                pauseVisualTimer();
              } else {
                resumeVisualTimer();
              }
            }}
            aria-label={isRunning ? t('Pause timer') : t('Resume timer')}
            className="w-8 h-8 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/80 dark:hover:bg-amber-900 text-amber-950 dark:text-amber-200 flex items-center justify-center cursor-pointer transition-all active:scale-95"
          >
            {isRunning ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            clearVisualTimer();
          }}
          aria-label={t('Dismiss timer')}
          title={t('Dismiss timer')}
          className="w-8 h-8 rounded-xl bg-stone-100 hover:bg-rose-100 dark:bg-stone-800 dark:hover:bg-rose-950/50 text-stone-500 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-300 flex items-center justify-center cursor-pointer transition-all active:scale-95"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
