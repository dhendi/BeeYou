import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Flame,
  Trophy,
  Calendar,
  TrendingUp,
  Printer,
  Copy,
  Check,
  Crown,
  HeartHandshake,
  Compass,
  MessageSquare,
  Sparkles,
  Info,
  ChevronRight,
  X,
  Smile,
  ShieldCheck,
  Activity,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { playChime } from '../../utils/audio';
import { t } from '../../services/translator';
import {
  generateDailyHeatmap,
  calculateStreakMetrics,
  DailyHeatmapCell
} from '../../utils/analyticsHeatmapHelper';

interface CaregiverAnalyticsHeatmapProps {
  onShowNotification?: (msg: string) => void;
  selectedWindow?: 7 | 30 | 90;
  onWindowChange?: (w: 7 | 30 | 90) => void;
}

export const CaregiverAnalyticsHeatmap: React.FC<CaregiverAnalyticsHeatmapProps> = ({
  onShowNotification,
  selectedWindow = 7,
  onWindowChange,
}) => {
  const {
    childProfile,
    dailyRecollections,
    routines,
    habits,
    adventures,
    favoriteSentences,
    isPremium,
    triggerUpgrade,
    openPrintSchedule,
  } = useApp();

  const [activeWindow, setActiveWindow] = useState<7 | 30 | 90>(selectedWindow);
  const [inspectedDay, setInspectedDay] = useState<DailyHeatmapCell | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const handleWindowSelect = (w: 7 | 30 | 90) => {
    if (w > 7 && !isPremium) {
      triggerUpgrade(t('BeeYou Plus unlocks 30-day and 90-day clinical streak heatmaps, quarterly IEP progress trends, and printable reports!'));
      return;
    }
    setActiveWindow(w);
    onWindowChange?.(w);
    playChime('tap');
  };

  // Generate heatmap cells
  const heatmapCells = useMemo(() => {
    return generateDailyHeatmap(
      activeWindow,
      dailyRecollections,
      routines,
      habits,
      adventures,
      favoriteSentences
    );
  }, [activeWindow, dailyRecollections, routines, habits, adventures, favoriteSentences]);

  // Compute streak and regulation metrics
  const streakMetrics = useMemo(() => {
    return calculateStreakMetrics(heatmapCells);
  }, [heatmapCells]);

  const handleCopySummary = () => {
    const text = `BEEYOU CLINICAL STREAK & REGULATION SUMMARY
Child: ${childProfile.name || 'Child'} | Window: Past ${activeWindow} Days
- Active Streak: ${streakMetrics.currentStreak} day(s) (Longest: ${streakMetrics.longestStreak} days)
- Positive Regulation Index: ${streakMetrics.positiveRegulationRatio}% calm/regulated
- Total Active Adherence Days: ${streakMetrics.totalActiveDays}/${activeWindow} (${streakMetrics.adherencePercentage}%)
- Routines Tracked: ${routines.length} routines | Daily Habits: ${habits.length} habits
Generated on: ${new Date().toLocaleDateString()}`;

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      setCopiedSummary(true);
      playChime('star');
      onShowNotification?.(t('Clinical streak summary copied to clipboard!'));
      setTimeout(() => setCopiedSummary(false), 2500);
    }
  };

  const getStatusColor = (status: DailyHeatmapCell['regulationStatus']) => {
    switch (status) {
      case 'great':
        return 'bg-emerald-500 text-white border-emerald-600';
      case 'good':
        return 'bg-teal-500 text-white border-teal-600';
      case 'okay':
        return 'bg-amber-400 text-slate-900 border-amber-500';
      case 'difficult':
        return 'bg-orange-400 text-white border-orange-500';
      case 'very_hard':
        return 'bg-rose-500 text-white border-rose-600';
      default:
        return 'bg-slate-100 text-slate-400 border-slate-200 border-dashed';
    }
  };

  const getStatusBadge = (status: DailyHeatmapCell['regulationStatus']) => {
    switch (status) {
      case 'great':
        return { label: t('Great & Regulated'), bg: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
      case 'good':
        return { label: t('Positive & Smooth'), bg: 'bg-teal-100 text-teal-900 border-teal-300' };
      case 'okay':
        return { label: t('Average / Mixed'), bg: 'bg-amber-100 text-amber-900 border-amber-300' };
      case 'difficult':
        return { label: t('Sensory Challenges'), bg: 'bg-orange-100 text-orange-900 border-orange-300' };
      case 'very_hard':
        return { label: t('Overstimulated / Overload'), bg: 'bg-rose-100 text-rose-900 border-rose-300' };
      default:
        return { label: t('No Check-In Recorded'), bg: 'bg-slate-100 text-slate-500 border-slate-200' };
    }
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
      {/* 1. Header & Timeframe Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 text-[10px] font-black uppercase tracking-wider border border-indigo-200">
              {t('Clinical Analytics')}
            </span>
            <span className="text-xs font-bold text-slate-500">
              {activeWindow === 7 ? t('7-Day Focus') : activeWindow === 30 ? t('30-Day Monthly Trend') : t('90-Day Quarterly IEP')}
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
            {t('Daily Consistency & Regulation Heatmap')}
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {t('Track multi-week sensory regulation, habit streaks, routine mastery, and community outings.')}
          </p>
        </div>

        {/* Time Window Buttons & Print Action */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => handleWindowSelect(7)}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                activeWindow === 7 ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('7 Days')}
            </button>
            <button
              type="button"
              onClick={() => handleWindowSelect(30)}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                activeWindow === 30 ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{t('30 Days')}</span>
              {!isPremium && <Crown className="w-3 h-3 text-amber-500" />}
            </button>
            <button
              type="button"
              onClick={() => handleWindowSelect(90)}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                activeWindow === 90 ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{t('90 Days')}</span>
              {!isPremium && <Crown className="w-3 h-3 text-amber-500" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playChime('tap');
              openPrintSchedule({ mode: 'iep-report' });
            }}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t('Print / PDF Report')}</span>
          </button>
        </div>
      </div>

      {/* 2. Key Executive Streak & Clinical Banners */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Active Streak */}
        <div className="p-3.5 rounded-2xl border-2 border-amber-200 bg-linear-to-br from-amber-50 to-orange-50/40">
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-[10px] font-black uppercase tracking-wider">{t('Active Streak')}</span>
            <Flame className="w-4 h-4 text-orange-500 fill-orange-400" />
          </div>
          <div className="text-2xl font-black text-amber-950 mt-1">
            {streakMetrics.currentStreak} <span className="text-xs font-bold text-amber-800">{t('days')}</span>
          </div>
          <span className="text-[10px] text-amber-700/80 font-bold block mt-0.5">
            {t('Best record')}: {streakMetrics.longestStreak} {t('days')}
          </span>
        </div>

        {/* Positive Regulation */}
        <div className="p-3.5 rounded-2xl border-2 border-emerald-200 bg-linear-to-br from-emerald-50 to-teal-50/40">
          <div className="flex items-center justify-between text-emerald-800">
            <span className="text-[10px] font-black uppercase tracking-wider">{t('Regulated Days')}</span>
            <HeartHandshake className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-950 mt-1">
            {streakMetrics.positiveRegulationRatio}%
          </div>
          <span className="text-[10px] text-emerald-700/80 font-bold block mt-0.5">
            {t('Calm & positive regulation')}
          </span>
        </div>

        {/* Routine Adherence */}
        <div className="p-3.5 rounded-2xl border-2 border-blue-200 bg-linear-to-br from-blue-50 to-indigo-50/40">
          <div className="flex items-center justify-between text-blue-800">
            <span className="text-[10px] font-black uppercase tracking-wider">{t('Active Adherence')}</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-blue-950 mt-1">
            {streakMetrics.adherencePercentage}%
          </div>
          <span className="text-[10px] text-blue-700/80 font-bold block mt-0.5">
            {streakMetrics.totalActiveDays} of {activeWindow} {t('days active')}
          </span>
        </div>

        {/* Outing Mastery */}
        <div className="p-3.5 rounded-2xl border-2 border-purple-200 bg-linear-to-br from-purple-50 to-pink-50/40">
          <div className="flex items-center justify-between text-purple-800">
            <span className="text-[10px] font-black uppercase tracking-wider">{t('Community Outings')}</span>
            <Compass className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-950 mt-1">
            {adventures.reduce((acc, a) => acc + (a.completedCount || 0), 0)} <span className="text-xs font-bold text-purple-800">{t('done')}</span>
          </div>
          <span className="text-[10px] text-purple-700/80 font-bold block mt-0.5">
            {adventures.length} {t('life adventures')}
          </span>
        </div>
      </div>

      {/* 3. The Visual Daily Heatmap Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-slate-700">
            {t('Daily Regulation & Routine Matrix')}
          </span>
          <span className="text-[11px] font-bold text-slate-400">
            {t('Tap any day to inspect breakdown')}
          </span>
        </div>

        {activeWindow === 7 ? (
          /* 7-DAY EXPANDED COLUMN CARDS */
          <div className="grid grid-cols-2 sm:grid-cols-7 gap-2.5">
            {heatmapCells.map((cell) => {
              const isSelected = inspectedDay?.dateStr === cell.dateStr;
              const statusBadge = getStatusBadge(cell.regulationStatus);

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => {
                    setInspectedDay(cell);
                    playChime('tap');
                  }}
                  className={`p-3 rounded-2xl border-2 transition-all text-left flex flex-col justify-between h-36 cursor-pointer relative ${
                    isSelected
                      ? 'border-indigo-600 ring-2 ring-indigo-400/40 shadow-md bg-indigo-50/40'
                      : cell.isToday
                      ? 'border-amber-400 bg-amber-50/30 hover:border-amber-500'
                      : 'border-slate-200 bg-slate-50/40 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      {cell.dayLabel}
                    </span>
                    <span className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center ${
                      cell.isToday ? 'bg-amber-500 text-white' : 'text-slate-800 bg-white border border-slate-200'
                    }`}>
                      {cell.dayNumber}
                    </span>
                  </div>

                  {/* Regulation Dot & Status */}
                  <div className="my-1">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-3 h-3 rounded-full shrink-0 ${
                        cell.regulationStatus === 'great' ? 'bg-emerald-500' :
                        cell.regulationStatus === 'good' ? 'bg-teal-500' :
                        cell.regulationStatus === 'okay' ? 'bg-amber-400' :
                        cell.regulationStatus === 'difficult' ? 'bg-orange-400' :
                        cell.regulationStatus === 'very_hard' ? 'bg-rose-500' : 'bg-slate-300'
                      }`} />
                      <span className="text-[11px] font-bold text-slate-700 truncate block">
                        {statusBadge.label.split(' ')[0]}
                      </span>
                    </div>
                  </div>

                  {/* Routine & Habit Pill */}
                  <div className="space-y-1 w-full pt-1 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                      <span>{t('Routines')}</span>
                      <span className="font-black text-slate-700">{cell.routineCompletionRate}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all"
                        style={{ width: `${cell.routineCompletionRate}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* 30-DAY / 90-DAY COMPACT MATRIX HEATMAP */
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-3">
            <div className="flex flex-wrap gap-2 justify-start sm:justify-between">
              {heatmapCells.map((cell) => {
                const isSelected = inspectedDay?.dateStr === cell.dateStr;
                const statusColor = getStatusColor(cell.regulationStatus);

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    title={`${cell.formattedDate}: ${cell.regulationStatus}`}
                    onClick={() => {
                      setInspectedDay(cell);
                      playChime('tap');
                    }}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl font-black text-xs flex flex-col items-center justify-center transition-all cursor-pointer relative shadow-2xs border ${statusColor} ${
                      isSelected ? 'ring-3 ring-indigo-500 ring-offset-1 scale-105' : 'hover:scale-105'
                    }`}
                  >
                    <span>{cell.dayNumber}</span>
                    {cell.adventuresDoneCount > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-300 absolute bottom-1" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Heatmap Legend */}
            <div className="flex items-center gap-3 pt-3 border-t border-slate-200 text-[11px] font-bold text-slate-600 flex-wrap">
              <span className="text-slate-400 uppercase text-[10px] font-black">{t('Legend')}:</span>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-md bg-emerald-500 inline-block" />
                <span>{t('Great / Calmed')}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-md bg-teal-500 inline-block" />
                <span>{t('Good')}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-md bg-amber-400 inline-block" />
                <span>{t('Moderate')}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-md bg-orange-400 inline-block" />
                <span>{t('Sensory Strain')}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-md bg-rose-500 inline-block" />
                <span>{t('Overstimulated')}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-md bg-slate-200 inline-block border border-dashed border-slate-400" />
                <span>{t('Unlogged')}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Interactive Day Inspector Card (Shown on click) */}
      {inspectedDay && (
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border-2 border-indigo-200 shadow-sm space-y-3 animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span className="font-black text-sm text-slate-900">
                {inspectedDay.formattedDate} ({inspectedDay.dayLabel})
              </span>
              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${getStatusBadge(inspectedDay.regulationStatus).bg}`}>
                {getStatusBadge(inspectedDay.regulationStatus).label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setInspectedDay(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 block">{t('Energy State')}</span>
              <span className="font-black text-slate-800 capitalize mt-0.5 block">
                {inspectedDay.energyLevel || t('Calm')}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 block">{t('Routine Adherence')}</span>
              <span className="font-black text-emerald-700 mt-0.5 block">
                {inspectedDay.routineCompletionRate}% {t('done')}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 block">{t('Daily Habits')}</span>
              <span className="font-black text-blue-700 mt-0.5 block">
                {inspectedDay.habitsDoneCount}/{inspectedDay.totalHabits} {t('checked')}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 block">{t('AAC Utterances')}</span>
              <span className="font-black text-teal-700 mt-0.5 block">
                {inspectedDay.aacUtteranceCount} {t('words vocalized')}
              </span>
            </div>
          </div>

          {inspectedDay.recollection?.mainChallenge && inspectedDay.recollection.mainChallenge !== 'none' && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs">
              <span className="font-black text-amber-900 block mb-0.5">{t('Recorded Challenge')}:</span>
              <span className="font-semibold text-amber-800 capitalize">
                {inspectedDay.recollection.mainChallenge.replace(/_/g, ' ')}
              </span>
            </div>
          )}

          {inspectedDay.recollection?.bestWin && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
              <span className="font-black text-emerald-900 block mb-0.5">{t('Celebrated Win / Coping')}:</span>
              <span className="font-semibold text-emerald-800 capitalize">
                {inspectedDay.recollection.bestWin.replace(/_/g, ' ')}
              </span>
            </div>
          )}

          {inspectedDay.recollection?.notes && (
            <p className="text-xs text-slate-600 font-medium italic pt-1">
              "{inspectedDay.recollection.notes}"
            </p>
          )}
        </div>
      )}

      {/* 5. Quick Export Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 flex-wrap gap-2 text-xs">
        <span className="text-slate-500 font-semibold">
          {t('Prepared for Speech Therapists, OTs, Pediatricians & School IEP Teams')}
        </span>
        <button
          type="button"
          onClick={handleCopySummary}
          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1.5 cursor-pointer transition active:scale-95"
        >
          {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedSummary ? t('Copied Summary!') : t('Copy Streak Summary')}</span>
        </button>
      </div>
    </div>
  );
};
