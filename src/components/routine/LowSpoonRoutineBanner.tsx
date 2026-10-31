import React from 'react';
import { useApp } from '../../context/AppContext';
import { playChime } from '../../utils/audio';
import { t } from '../../services/translator';
import { getSpoonStatus } from '../../utils/spoonHelper';
import { SpoonSticker } from '../icons/JournalStickers';
import { Check, Moon, Zap, Eye, EyeOff, BatteryCharging } from 'lucide-react';

interface LowSpoonRoutineBannerProps {
  onOpenSpoonBudget?: () => void;
}

export const LowSpoonRoutineBanner: React.FC<LowSpoonRoutineBannerProps> = ({
  onOpenSpoonBudget,
}) => {
  const {
    isLowSpoonMode,
    setIsLowSpoonMode,
    lowSpoonViewFilter,
    setLowSpoonViewFilter,
    getTodaySpoonEntry,
    activeTheme,
    userAgeGroup,
    rechargeTodaySpoons,
  } = useApp();

  const isAdult = userAgeGroup === 'adult';
  const todayEntry = getTodaySpoonEntry ? getTodaySpoonEntry() : null;
  const spoonStatus = getSpoonStatus(todayEntry);

  const handleToggleMode = () => {
    setIsLowSpoonMode((prev) => !prev);
    try {
      playChime('tap');
    } catch {}
  };

  const handleSetFilter = (filter: 'essentials_only' | 'dim_optional') => {
    setLowSpoonViewFilter(filter);
    try {
      playChime('tap');
    } catch {}
  };

  // ACTIVE LOW SPOON / GENTLE MODE BANNER
  if (isLowSpoonMode) {
    return (
      <div className="w-full p-4 rounded-3xl bg-gradient-to-r from-amber-50 via-teal-50/60 to-indigo-50/40 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border-2 border-amber-300 dark:border-amber-700/70 shadow-sm space-y-3 animate-in fade-in select-none">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 flex items-center justify-center p-1.5 shadow-inner shrink-0">
              <SpoonSticker className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-200">
                  {t('Gentle Mode Active')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-900/80 text-amber-950 dark:text-amber-100">
                  {t('Low Energy & Recovery')}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5">
                {t('Focusing on essential self-care only. Rest is productive — take it easy today!')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            {spoonStatus.hasEntry && (
              <button
                type="button"
                onClick={onOpenSpoonBudget}
                className="text-xs font-bold px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50 cursor-pointer shadow-2xs"
                title={t('View Spoon Budget')}
              >
                <span>{spoonStatus.remaining} / {spoonStatus.total} {t('spoons')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => rechargeTodaySpoons('Sensory Rest Break', 1)}
              className="text-xs font-black px-2.5 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-200 cursor-pointer shadow-2xs flex items-center gap-1 active:scale-95"
              title={t('Quick sensory recharge (+1 spoon)')}
            >
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
              <span>+1 {t('Recharge')}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMode}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-stone-200 dark:bg-slate-800 hover:bg-stone-300 dark:hover:bg-slate-700 text-stone-800 dark:text-stone-200 transition cursor-pointer"
            >
              <span>{t('Exit Gentle Mode')}</span>
            </button>
          </div>
        </div>

        {/* Filter Controls: Essentials Only vs Show All (Dimmed) */}
        <div className="pt-2 border-t border-amber-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 p-0.5 rounded-2xl bg-white/80 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 shadow-inner">
            <button
              type="button"
              onClick={() => handleSetFilter('essentials_only')}
              className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 ${
                lowSpoonViewFilter === 'essentials_only'
                  ? 'bg-amber-500 text-white shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>{t('Essentials Only')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSetFilter('dim_optional')}
              className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 ${
                lowSpoonViewFilter === 'dim_optional'
                  ? 'bg-amber-500 text-white shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t('Show All (Dim Optional)')}</span>
            </button>
          </div>

          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {lowSpoonViewFilter === 'essentials_only'
              ? t('Non-essential steps are hidden to keep your schedule light and achievable.')
              : t('Optional steps are dimmed with a skip/rest option.')}
          </span>
        </div>
      </div>
    );
  }

  // INACTIVE: SHOW PROACTIVE LOW ENERGY SUGGESTION OR DISCREET TOGGLE
  return (
    <div className="w-full flex items-center justify-between p-2.5 px-3.5 rounded-2xl bg-stone-100/80 dark:bg-slate-900/60 border border-stone-200 dark:border-slate-800 text-xs select-none">
      <div className="flex items-center gap-2">
        <SpoonSticker className="w-4 h-4 object-contain shrink-0" />
        {spoonStatus.isLow ? (
          <span className="font-bold text-amber-900 dark:text-amber-200">
            {t('Low Spoons Today')} ({spoonStatus.remaining}/{spoonStatus.total}): {t('Feeling tired?')}
          </span>
        ) : (
          <span className="font-semibold text-stone-600 dark:text-stone-300">
            {spoonStatus.hasEntry
              ? `${spoonStatus.remaining} / ${spoonStatus.total} ${t('spoons remaining')}`
              : t('Need a low-energy day?')}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {spoonStatus.isLow && (
          <button
            type="button"
            onClick={() => rechargeTodaySpoons('Sensory Pause', 1)}
            className="px-2.5 py-1 rounded-xl font-black text-xs bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-200 cursor-pointer flex items-center gap-1 shadow-2xs active:scale-95"
            title={t('Take a quick sensory rest break to restore 1 spoon')}
          >
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
            <span>+1 {t('Rest')}</span>
          </button>
        )}

        {onOpenSpoonBudget && !spoonStatus.hasEntry && (
          <button
            type="button"
            onClick={onOpenSpoonBudget}
            className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
          >
            {t('Log Spoons')}
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleMode}
          className={`px-3 py-1 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 shadow-2xs ${
            spoonStatus.isLow
              ? 'bg-amber-500 hover:bg-amber-600 text-white animate-pulse'
              : 'bg-white dark:bg-slate-800 text-stone-700 dark:text-stone-200 hover:bg-stone-50 border border-stone-300 dark:border-slate-700'
          }`}
        >
          <span>{t('Gentle Mode')}</span>
        </button>
      </div>
    </div>
  );
};
