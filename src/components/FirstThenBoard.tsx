import React from 'react';
import { useApp } from '../context/AppContext';
import { Routine, VisualScheduleStep } from '../types';
import { RoutineStickerIcon } from './icons/JournalStickers';
import { playChime, speakText, playAudioUrl } from '../utils/audio';
import { triggerHaptic } from '../services/haptics';
import { t } from '../services/translator';
import { Check, ArrowRight, Volume2, Mic } from 'lucide-react';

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
  const { activeTheme, soundEffects } = useApp();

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
      emoji: routine.firstThen!.thenEmoji || 'star',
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
      emoji: 'star',
      completed: false,
    };
  }

  const isFirstCompleted = !!firstStep.completed;
  const isThenCompleted = !!thenStep.completed;
  const [speakingTarget, setSpeakingTarget] = React.useState<'first' | 'then' | 'sequence' | null>(null);

  const handleToggleFirst = () => {
    if (firstStep.id && onToggleStep) {
      onToggleStep(firstStep.id);
    } else {
      triggerHaptic('light');
      if (soundEffects) {
        playChime(!isFirstCompleted ? 'star' : 'tap');
      }
    }
  };

  const handleToggleThen = () => {
    if (thenStep.id && onToggleStep) {
      onToggleStep(thenStep.id);
    } else {
      triggerHaptic('light');
      if (soundEffects) {
        playChime(!isThenCompleted ? 'star' : 'tap');
      }
    }
  };

  const handleSpeakFirst = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSpeakingTarget('first');
    if (firstStep.audioDataUrl) {
      void playAudioUrl(firstStep.audioDataUrl, firstStep.title || 'First task');
    } else {
      const title = t(firstStep.title || 'First task');
      speakText(`${t('First')}: ${title}`);
    }
    setTimeout(() => setSpeakingTarget(null), 2500);
  };

  const handleSpeakThen = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSpeakingTarget('then');
    if (thenStep.audioDataUrl) {
      void playAudioUrl(thenStep.audioDataUrl, thenStep.title || 'Then task');
    } else {
      const title = t(thenStep.title || 'Then task');
      speakText(`${t('Then')}: ${title}`);
    }
    setTimeout(() => setSpeakingTarget(null), 2500);
  };

  const handleSpeakSequence = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSpeakingTarget('sequence');
    const firstTitle = t(firstStep.title || 'First task');
    const thenTitle = t(thenStep.title || 'Next task');
    if (isFirstCompleted) {
      speakText(`${t('First is complete!')} ${t('Now then')}: ${thenTitle}`);
    } else {
      speakText(`${t('First')}: ${firstTitle}. ${t('Then')}: ${thenTitle}.`);
    }
    setTimeout(() => setSpeakingTarget(null), 4000);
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

        {/* Read Entire Sequence Aloud Button */}
        <button
          type="button"
          onClick={handleSpeakSequence}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border shadow-2xs active:scale-95 ${
            speakingTarget === 'sequence'
              ? 'bg-amber-400 text-amber-950 border-amber-500 scale-102 shadow-xs font-black'
              : 'bg-white/90 dark:bg-slate-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-slate-700 hover:bg-stone-100'
          }`}
          title={t('Read First-Then sequence aloud')}
          aria-label={t('Read First-Then sequence aloud')}
        >
          <Volume2 className={`w-3.5 h-3.5 ${speakingTarget === 'sequence' ? 'animate-bounce text-amber-950' : 'text-stone-500 dark:text-stone-400'}`} />
          <span className="hidden sm:inline">{t('Read Sequence')}</span>
        </button>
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
            <div className="flex items-center gap-1.5">
              <span className="px-3 py-1 rounded-xl bg-amber-200 dark:bg-amber-900/80 text-amber-950 dark:text-amber-100 text-xs font-black uppercase tracking-wider">
                {t('FIRST')}
              </span>
              {firstStep.audioDataUrl && (
                <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 text-[10px] font-black border border-purple-200 dark:border-purple-800 flex items-center gap-1" title={`${firstStep.audioRecordedBy || 'Caregiver'} Voice Attached`}>
                  <Mic className="w-2.5 h-2.5 text-purple-600 dark:text-purple-400" />
                  <span>{firstStep.audioRecordedBy || t('Voice')}</span>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleSpeakFirst}
              title={t('Read First task aloud')}
              aria-label={t('Read First task aloud')}
              className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all border ${
                speakingTarget === 'first'
                  ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-xs scale-105'
                  : firstStep.audioDataUrl
                  ? 'bg-purple-100 dark:bg-purple-950 hover:bg-purple-200 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                  : 'bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-stone-600 dark:text-stone-300 border-stone-200/60 dark:border-slate-700'
              }`}
            >
              <Volume2 className={`w-3.5 h-3.5 ${speakingTarget === 'first' ? 'animate-pulse' : ''}`} />
            </button>
          </div>

          <div className="flex flex-col items-center text-center gap-2 py-2">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-slate-800 p-1 flex items-center justify-center shrink-0 border border-amber-200/80 dark:border-slate-700 shadow-2xs mx-auto">
              <RoutineStickerIcon
                emoji={firstStep.emoji || routine.emoji}
                title={firstStep.title}
                size={56}
                className="w-14 h-14 object-contain"
              />
            </div>
            <div className="w-full text-center flex flex-col items-center min-w-0">
              <h3 className={`text-sm sm:text-base font-black leading-snug line-clamp-2 text-center break-words ${isFirstCompleted ? 'line-through text-stone-500 dark:text-stone-400' : 'text-stone-900 dark:text-stone-100'}`}>
                {firstStep.title}
              </h3>
              {firstStep.durationMin && (
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-400 text-center mt-0.5">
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
                isThenCompleted
                  ? 'bg-emerald-300 dark:bg-emerald-900/80 text-emerald-950 dark:text-emerald-100'
                  : isFirstCompleted
                  ? 'bg-lime-300 dark:bg-lime-900/80 text-lime-950 dark:text-lime-100'
                  : 'bg-stone-200 dark:bg-slate-800 text-stone-700 dark:text-stone-300'
              }`}>
                {t('THEN')}
              </span>
              {thenStep.audioDataUrl && (
                <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 text-[10px] font-black border border-purple-200 dark:border-purple-800 flex items-center gap-1" title={`${thenStep.audioRecordedBy || 'Caregiver'} Voice Attached`}>
                  <Mic className="w-2.5 h-2.5 text-purple-600 dark:text-purple-400" />
                  <span>{thenStep.audioRecordedBy || t('Voice')}</span>
                </span>
              )}
              {isFirstCompleted && !isThenCompleted && (
                <span className="text-[10px] font-black text-lime-700 dark:text-lime-300 animate-bounce">
                  {t('Your turn!')}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleSpeakThen}
              title={t('Read Then task aloud')}
              aria-label={t('Read Then task aloud')}
              className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-all border ${
                speakingTarget === 'then'
                  ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-xs scale-105'
                  : thenStep.audioDataUrl
                  ? 'bg-purple-100 dark:bg-purple-950 hover:bg-purple-200 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                  : 'bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-stone-600 dark:text-stone-300 border-stone-200/60 dark:border-slate-700'
              }`}
            >
              <Volume2 className={`w-3.5 h-3.5 ${speakingTarget === 'then' ? 'animate-pulse' : ''}`} />
            </button>
          </div>

          <div className="flex flex-col items-center text-center gap-2 py-2">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-slate-800 p-1 flex items-center justify-center shrink-0 border border-amber-200/80 dark:border-slate-700 shadow-2xs mx-auto">
              <RoutineStickerIcon
                emoji={thenStep.emoji || 'star'}
                title={thenStep.title}
                size={56}
                className="w-14 h-14 object-contain"
              />
            </div>
            <div className="w-full text-center flex flex-col items-center min-w-0">
              <h3 className={`text-sm sm:text-base font-black leading-snug line-clamp-2 text-center break-words ${isThenCompleted ? 'line-through text-stone-500 dark:text-stone-400' : 'text-stone-900 dark:text-stone-100'}`}>
                {thenStep.title}
              </h3>
              {thenStep.durationMin && (
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-400 text-center mt-0.5">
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
