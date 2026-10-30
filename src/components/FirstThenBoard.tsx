import React from 'react';
import { useApp } from '../context/AppContext';
import { Routine, VisualScheduleStep } from '../types';
import { RoutineStickerIcon } from './icons/JournalStickers';
import { playChime, speakText } from '../utils/audio';
import { t } from '../services/translator';
import { Check, ArrowRight, Volume2 } from 'lucide-react';

interface FirstThenBoardProps {
  routine: Routine;
  onToggleStep?: (stepId: string) => void;
  className?: string;
}

export const FirstThenBoard: React.FC<FirstThenBoardProps> = ({
  routine,
  onToggleStep,
  className = '',
}) => {
  const { activeTheme } = useApp();

  // Determine First and Then steps dynamically
  // 1. Current active incomplete step is FIRST
  // 2. Following incomplete or next chronological step is THEN
  const steps = routine.steps || [];
  const pendingSteps = steps.filter((s) => !s.completed);
  const allCompleted = steps.length > 0 && pendingSteps.length === 0;
  const hasCustomFirstThen = !!(routine.firstThen?.first && routine.firstThen?.then);

  let firstStep: Partial<VisualScheduleStep>;
  let thenStep: Partial<VisualScheduleStep>;

  if (hasCustomFirstThen && steps.length === 0) {
    firstStep = {
      id: 'first-step',
      title: routine.firstThen!.first,
      emoji: routine.firstThen!.firstEmoji || routine.emoji,
      completed: routine.firstThen!.completedFirst || false,
    };
    thenStep = {
      id: 'then-step',
      title: routine.firstThen!.then,
      emoji: routine.firstThen!.thenEmoji || '⭐',
      completed: routine.firstThen!.completedThen || false,
    };
  } else if (allCompleted) {
    firstStep = steps[steps.length - 2] || steps[0] || {};
    thenStep = steps[steps.length - 1] || steps[0] || {};
  } else {
    firstStep = pendingSteps[0] || steps[0] || {};
    const firstIndex = steps.findIndex((s) => s.id === firstStep.id);
    thenStep = pendingSteps[1] || steps[firstIndex + 1] || {
      id: 'reward-step',
      title: routine.firstThen?.then || t('Free Play & Sticker Reward'),
      emoji: '⭐',
      completed: false,
    };
  }

  const isFirstCompleted = !!firstStep.completed;
  const isThenCompleted = !!thenStep.completed;

  const handleToggleFirst = () => {
    if (firstStep.id && onToggleStep) {
      onToggleStep(firstStep.id);
    }
    if (!isFirstCompleted) {
      playChime('celebrate');
    } else {
      playChime('tap');
    }
  };

  const handleToggleThen = () => {
    if (thenStep.id && onToggleStep) {
      onToggleStep(thenStep.id);
    }
    if (!isThenCompleted) {
      playChime('celebrate');
    } else {
      playChime('tap');
    }
  };

  const handleSpeakFirst = (e: React.MouseEvent) => {
    e.stopPropagation();
    speakText(`First: ${firstStep.title || 'First task'}`);
  };

  const handleSpeakThen = (e: React.MouseEvent) => {
    e.stopPropagation();
    speakText(`Then: ${thenStep.title || 'Then task'}`);
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            {t('First-Then Visual Board')}
          </span>
          <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
            {allCompleted
              ? t('All routine steps finished! Great job!')
              : isFirstCompleted && !isThenCompleted
              ? t('1 of 2 done — almost there!')
              : isThenCompleted
              ? t('All done! Great job!')
              : t('Step by step')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch relative">
        {/* FIRST CARD */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleToggleFirst}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleToggleFirst();
            }
          }}
          className={`p-4 rounded-3xl border-3 transition-all cursor-pointer select-none active:scale-[0.98] flex flex-col justify-between gap-3 shadow-sm ${
            isFirstCompleted
              ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600'
              : 'bg-[#FFFDF7] dark:bg-slate-900 border-amber-300 dark:border-amber-700/80 hover:border-amber-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-xl bg-amber-200 dark:bg-amber-900/80 text-amber-950 dark:text-amber-100 text-xs font-black uppercase tracking-wider">
              {t('FIRST')}
            </span>
            <button
              type="button"
              onClick={handleSpeakFirst}
              title={t('Read aloud')}
              className="w-7 h-7 rounded-full bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer transition-all"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3 py-1">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-slate-800 p-1 flex items-center justify-center shrink-0 border border-amber-200/80 dark:border-slate-700 shadow-2xs">
              <RoutineStickerIcon
                emoji={firstStep.emoji || routine.emoji}
                title={firstStep.title}
                size={56}
                className="w-14 h-14 object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className={`text-base font-black leading-snug line-clamp-2 ${isFirstCompleted ? 'line-through text-stone-500 dark:text-stone-400' : 'text-stone-900 dark:text-stone-100'}`}>
                {firstStep.title}
              </h3>
              {firstStep.durationMin && (
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-400">
                  {firstStep.durationMin} {t('min')}
                </span>
              )}
            </div>
          </div>

          <div className={`py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all ${
            isFirstCompleted
              ? 'bg-emerald-500 text-white shadow-xs'
              : 'bg-amber-100 hover:bg-amber-200 text-amber-950 dark:bg-amber-900/60 dark:text-amber-100'
          }`}>
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{isFirstCompleted ? t('Completed!') : t('Tap when finished')}</span>
          </div>
        </div>

        {/* THEN CARD */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleToggleThen}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleToggleThen();
            }
          }}
          className={`p-4 rounded-3xl border-3 transition-all cursor-pointer select-none active:scale-[0.98] flex flex-col justify-between gap-3 shadow-sm ${
            isThenCompleted
              ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600'
              : isFirstCompleted
                ? 'bg-lime-50/80 dark:bg-lime-950/40 border-lime-400 dark:border-lime-600 ring-2 ring-lime-400/50 animate-pulse'
                : 'bg-[#FFFDF7] dark:bg-slate-900 border-stone-200 dark:border-slate-800 opacity-90'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className={`px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider ${
                isFirstCompleted
                  ? 'bg-lime-300 dark:bg-lime-900/80 text-lime-950 dark:text-lime-100'
                  : 'bg-stone-200 dark:bg-slate-800 text-stone-700 dark:text-stone-300'
              }`}>
                {t('THEN')}
              </span>
              {isFirstCompleted && !isThenCompleted && (
                <span className="text-[10px] font-black text-lime-700 dark:text-lime-300 animate-bounce">
                  {t('Your turn!')}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleSpeakThen}
              title={t('Read aloud')}
              className="w-7 h-7 rounded-full bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer transition-all"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3 py-1">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-slate-800 p-1 flex items-center justify-center shrink-0 border border-amber-200/80 dark:border-slate-700 shadow-2xs">
              <RoutineStickerIcon
                emoji={thenStep.emoji || '⭐'}
                title={thenStep.title}
                size={56}
                className="w-14 h-14 object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className={`text-base font-black leading-snug line-clamp-2 ${isThenCompleted ? 'line-through text-stone-500 dark:text-stone-400' : 'text-stone-900 dark:text-stone-100'}`}>
                {thenStep.title}
              </h3>
              {thenStep.durationMin && (
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-400">
                  {thenStep.durationMin} {t('min')}
                </span>
              )}
            </div>
          </div>

          <div className={`py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all ${
            isThenCompleted
              ? 'bg-emerald-500 text-white shadow-xs'
              : isFirstCompleted
                ? 'bg-lime-500 hover:bg-lime-600 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-stone-400'
          }`}>
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{isThenCompleted ? t('Completed!') : isFirstCompleted ? t('Ready to start!') : t('Locked until First is done')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
