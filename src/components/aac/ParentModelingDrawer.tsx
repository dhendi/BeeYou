import React, { useState } from 'react';
import {
  Sparkles,
  LayoutGrid,
  Search,
  HeartHandshake,
  X,
  Volume2,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { playChime, speakText } from '../../utils/audio';
import { t } from '../../services/translator';
import { GridStage } from '../../types/aac';

interface ModelingPromptCard {
  id: string;
  routine: string;
  phraseExample: string;
  tip: string;
  waitCue: string;
}

const PARENT_MODELING_PROMPTS: ModelingPromptCard[] = [
  {
    id: 'snack',
    routine: 'Snack Time',
    phraseExample: 'I want snack',
    tip: 'Tap "I want" + a food item together while holding the snack, then pause silently instead of quizzing.',
    waitCue: 'Wait 5 seconds',
  },
  {
    id: 'play',
    routine: 'Play & Bubbles',
    phraseExample: 'More please',
    tip: 'Pause a fun game briefly, model tapping "More" (or "Stop"), then respond immediately so words feel powerful.',
    waitCue: 'Model with joy',
  },
  {
    id: 'feelings',
    routine: 'Hard Moments',
    phraseExample: 'Help me',
    tip: 'When overwhelmed, calmly tap "Help" or "Break" on the board for them—show comfort without requiring speech.',
    waitCue: 'No demand',
  },
  {
    id: 'transitions',
    routine: 'All Done / Going Out',
    phraseExample: 'All done, let us go',
    tip: 'Tap "All done" right before cleanup and "Go" at the door so symbols connect directly to real-life actions.',
    waitCue: 'Daily routine',
  },
];

interface AacExpansionCoachPillProps {
  gridStage: GridStage;
  onOpenCaregiverTools: () => void;
  onOpenSymbols: () => void;
  onOpenModelingPrompts: () => void;
}

/**
 * Compact parent helper strip inside AAC surfacing 60/84-word matrix expansion,
 * the 3,000+ Mulberry symbols library, and offline Parent Modeling Prompts.
 */
export const AacExpansionCoachPill: React.FC<AacExpansionCoachPillProps> = ({
  gridStage,
  onOpenCaregiverTools,
  onOpenSymbols,
  onOpenModelingPrompts,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_aac_coach_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleCollapse = (next: boolean) => {
    setCollapsed(next);
    try {
      localStorage.setItem('beeyou_aac_coach_collapsed', next ? 'true' : 'false');
    } catch {}
    playChime('tap');
  };

  if (collapsed) {
    return (
      <div className="flex items-center justify-end px-1 pb-1">
        <button
          type="button"
          data-testid="aac-open-coach-bar-btn"
          onClick={() => handleToggleCollapse(false)}
          className="px-2.5 py-1 rounded-full bg-amber-100/95 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[11px] font-black flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
        >
          <HeartHandshake className="w-3.5 h-3.5 text-amber-700" />
          <span>{t('60/84 Words & Modeling Tips')}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="aac-expansion-coach-pill"
      className="mb-1.5 px-2.5 py-1.5 rounded-2xl bg-[#FFFDF7]/95 dark:bg-slate-900/95 border border-amber-200/90 dark:border-slate-700 shadow-2xs flex flex-wrap items-center justify-between gap-1.5"
    >
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {gridStage <= 3 && (
          <button
            type="button"
            data-testid="aac-coach-matrix-btn"
            onClick={() => {
              playChime('tap');
              onOpenCaregiverTools();
            }}
            className="px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>{t('Switch to 60/84 Words')}</span>
          </button>
        )}

        <button
          type="button"
          data-testid="aac-coach-symbols-btn"
          onClick={() => {
            playChime('tap');
            onOpenSymbols();
          }}
          className="px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border border-emerald-200 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Search className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{t('Search 3,000+ Mulberry Symbols')}</span>
        </button>

        <button
          type="button"
          data-testid="aac-coach-modeling-btn"
          onClick={() => {
            playChime('tap');
            onOpenModelingPrompts();
          }}
          className="px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors"
        >
          <HeartHandshake className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>{t('Model Together Prompts')}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => handleToggleCollapse(true)}
        aria-label={t('Minimize AAC parent tips')}
        className="p-1 rounded-lg hover:bg-stone-200/70 dark:hover:bg-slate-800 text-stone-500 dark:text-slate-400 cursor-pointer transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

interface ParentModelingPromptsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCaregiverTools: () => void;
  onOpenSymbols: () => void;
}

/**
 * Lightweight 1-tap offline activity cards coaching parents on Aided Language Stimulation
 * (model words naturally in daily routines without quizzing).
 */
export const ParentModelingPromptsModal: React.FC<ParentModelingPromptsModalProps> = ({
  isOpen,
  onClose,
  onOpenCaregiverTools,
  onOpenSymbols,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="parent-modeling-modal"
      onClick={onClose}
      className="fixed inset-0 z-[210] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-[28px] bg-[#FFFDF7] dark:bg-slate-900 border-2 border-amber-300 dark:border-slate-700 shadow-2xl p-4 sm:p-6 text-slate-900 dark:text-slate-100 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black leading-tight">
                {t('Model Together — Offline Everyday Tips')}
              </h3>
              <p className="text-xs font-semibold text-stone-600 dark:text-slate-300 mt-0.5">
                {t('Point, speak naturally, and pause 5 seconds. No quizzes or pressure needed.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="parent-modeling-close-btn"
            onClick={onClose}
            aria-label={t('Close Modeling Tips')}
            className="w-8 h-8 rounded-full bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {PARENT_MODELING_PROMPTS.map((card) => (
            <div
              key={card.id}
              data-testid={`modeling-prompt-card-${card.id}`}
              className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/90 border border-amber-200 dark:border-slate-700 shadow-2xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t(card.routine)}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-stone-100 dark:bg-slate-700 text-stone-700 dark:text-slate-200 text-[10px] font-bold flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{t(card.waitCue)}</span>
                </span>
              </div>

              <p className="text-xs font-semibold text-stone-700 dark:text-slate-200 leading-relaxed">
                {t(card.tip)}
              </p>

              <button
                type="button"
                onClick={() => {
                  speakText(card.phraseExample);
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/80 dark:hover:bg-amber-900 text-amber-950 dark:text-amber-200 text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{t('Hear Example')}: "{t(card.phraseExample)}"</span>
              </button>
            </div>
          ))}
        </div>

        {/* Direct Vocabulary Expansion Shortcuts */}
        <div className="pt-2 border-t border-amber-200/80 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCaregiverTools();
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center justify-between gap-2 cursor-pointer transition-all"
          >
            <span className="flex items-center gap-1.5">
              <LayoutGrid className="w-4 h-4 shrink-0" />
              <span>{t('Switch to 60 / 84 Words')}</span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSymbols();
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-between gap-2 cursor-pointer transition-all"
          >
            <span className="flex items-center gap-1.5">
              <Search className="w-4 h-4 shrink-0" />
              <span>{t('Browse 3,000+ Symbols')}</span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
