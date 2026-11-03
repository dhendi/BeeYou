import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Trash2, 
  Printer, 
  FileText, 
  Crown, 
  TrendingUp, 
  Activity, 
  ShieldCheck, 
  HeartPulse, 
  MessageSquare, 
  Copy, 
  BarChart3, 
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Sun,
  Moon,
  AlertCircle,
  PlusCircle,
  Check
} from 'lucide-react';
import { t } from '../../services/translator';
import { playChime } from '../../utils/audio';
import { getAlertHistory } from '../../services/caregiverSync';
import { DailyRecollectionEntry, MoodJournalEntry } from '../../types';
import { computeAacCommunicationMetrics } from '../../utils/aacAnalytics';
import { CaregiverAacIepProgressCard } from './CaregiverAacIepProgressCard';
import { CaregiverAnalyticsHeatmap } from './CaregiverAnalyticsHeatmap';
import { getCaregiverMoodCheckins, CaregiverMoodCheckin } from '../../services/caregiverDailyLog';
import { isAdultUser } from '../../utils/personaHelpers';

interface CaregiverDaySummaryTabProps {
  onShowNotification?: (msg: string) => void;
  onStartTour?: () => void;
}

type SummarySubTab = 'today' | 'history' | 'trends';

export const CaregiverDaySummaryTab: React.FC<CaregiverDaySummaryTabProps> = ({
  onShowNotification,
  onStartTour,
}) => {
  const {
    childProfile,
    dailyRecollections,
    setShowRecollectionModal,
    deleteDailyRecollection,
    clearAllDailyRecollections,
    moodJournalEntries,
    routines,
    habits,
    earnedStickers,
    currentMood,
    medications,
    getCyclePhaseInfo,
    isPremium,
    triggerUpgrade,
    openPrintSchedule,
    favoriteSentences,
    adventures,
    userPersona,
    userAgeGroup,
    userRole,
  } = useApp();

  const isAdult = isAdultUser(userPersona, userAgeGroup, userRole);
  const displayName = isAdult ? (childProfile.name || t('You')) : (childProfile.name || t('Child'));

  // Sub-tab navigation: 'today' | 'history' | 'trends'
  const [activeSubTab, setActiveSubTab] = useState<SummarySubTab>('today');

  // Density mode: Less Info (Compact) vs Detailed
  const [isCompactMode, setIsCompactMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('beeyou_day_summary_compact') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCompactMode = () => {
    setIsCompactMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('beeyou_day_summary_compact', String(next));
      } catch {}
      return next;
    });
  };

  // Expanded card tracking for compact history view
  const [expandedEntryIds, setExpandedEntryIds] = useState<Record<string, boolean>>({});
  const toggleEntryExpanded = (id: string) => {
    setExpandedEntryIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Raw therapist report disclosure toggle
  const [showReportPreview, setShowReportPreview] = useState(false);

  const habitsCompletedToday = habits.filter((h) => h.completedToday).length;
  const totalHabits = habits.length;
  const stars = earnedStickers.length;
  const completedRoutinesCount = routines.filter((r) => r.steps.length > 0 && r.steps.every((s) => s.completed)).length;

  const [copiedReport, setCopiedReport] = useState(false);
  const [filterPeriod, setFilterPeriod] = useState<'today' | '7days' | '30days' | '90days' | 'all'>('7days');
  const [widgetMoodCheckins, setWidgetMoodCheckins] = useState<CaregiverMoodCheckin[]>(() => getCaregiverMoodCheckins());

  React.useEffect(() => {
    const handleUpdate = () => {
      setWidgetMoodCheckins(getCaregiverMoodCheckins());
    };
    window.addEventListener('beeyou_caregiver_log_updated', handleUpdate);
    return () => window.removeEventListener('beeyou_caregiver_log_updated', handleUpdate);
  }, []);

  const aacMetrics = useMemo(() => {
    return computeAacCommunicationMetrics(favoriteSentences);
  }, [favoriteSentences]);

  // Compute sorted recollections
  const sortedRecollections = useMemo(() => {
    return [...dailyRecollections].sort((a, b) => b.timestamp - a.timestamp);
  }, [dailyRecollections]);

  // Today's entry if logged
  const todayEntry = useMemo(() => {
    const todayStr = new Date().toDateString();
    return sortedRecollections.find((e) => new Date(e.date).toDateString() === todayStr) || null;
  }, [sortedRecollections]);

  const displayedRecollections = useMemo(() => {
    if (filterPeriod === 'today') {
      const todayStr = new Date().toDateString();
      const todayEntries = sortedRecollections.filter((e) => new Date(e.date).toDateString() === todayStr);
      return todayEntries.length > 0 ? todayEntries : sortedRecollections.slice(0, 1);
    }
    if (!isPremium || filterPeriod === '7days') {
      return sortedRecollections.slice(0, 7);
    }
    if (filterPeriod === '30days') {
      return sortedRecollections.slice(0, 30);
    }
    if (filterPeriod === '90days') {
      return sortedRecollections.slice(0, 90);
    }
    return sortedRecollections;
  }, [sortedRecollections, isPremium, filterPeriod]);

  // Formatted Therapist Summary Generator (100% Free of unicode emojis)
  const generateTherapistSummary = () => {
    const alertsHistory = getAlertHistory();
    const cycle = getCyclePhaseInfo ? getCyclePhaseInfo() : null;
    const subjectName = childProfile.name || (isAdult ? 'Adult' : 'Child');
    const entriesToSummarize = displayedRecollections;
    const totalDays = entriesToSummarize.length;

    const greatOrGoodCount = entriesToSummarize.filter(
      (e) => e.overallDay === 'great' || e.overallDay === 'good'
    ).length;
    const difficultCount = entriesToSummarize.filter(
      (e) => e.overallDay === 'difficult' || e.overallDay === 'very_hard'
    ).length;
    const positiveRatio = totalDays > 0 ? Math.round((greatOrGoodCount / totalDays) * 100) : 100;

    // Routine & Habit Completion Rate
    const routineStats = routines.length > 0
      ? `${completedRoutinesCount}/${routines.length} routines completed today (${Math.round((completedRoutinesCount / routines.length) * 100)}%)`
      : 'Routines logged on device';

    // Top challenges & triggers
    const challengeCounts: Record<string, number> = {};
    entriesToSummarize.forEach((e) => {
      if (e.mainChallenge && e.mainChallenge !== 'none') {
        challengeCounts[e.mainChallenge] = (challengeCounts[e.mainChallenge] || 0) + 1;
      }
    });

    // Top wins
    const winCounts: Record<string, number> = {};
    entriesToSummarize.forEach((e) => {
      if (e.bestWin) {
        winCounts[e.bestWin] = (winCounts[e.bestWin] || 0) + 1;
      }
    });

    const periodLabel = 
      filterPeriod === 'today' ? 'Today Snapshot' :
      filterPeriod === '7days' ? 'Past 7 Days' :
      filterPeriod === '30days' ? 'Past 30 Days (Monthly Trend)' :
      filterPeriod === '90days' ? 'Past 90 Days (Quarterly IEP Review)' : 'All Time Clinical History';

    const lines: string[] = [
      `==================================================`,
      `BEEYOU CLINICAL, DOCTOR & IEP PROGRESS REPORT`,
      `Subject: ${subjectName} | Date Generated: ${new Date().toLocaleDateString()}`,
      `Evaluation Window: ${periodLabel} | Days Recorded: ${totalDays}`,
      `Positive Regulation Days: ${positiveRatio}% (${greatOrGoodCount}/${totalDays || 1})`,
      `Difficult / Sensory Challenge Days: ${difficultCount}/${totalDays || 1}`,
      `==================================================\n`,

      `1. ROUTINE & HABIT ADHERENCE:`,
      `- Current Daily Routine Adherence: ${routineStats}`,
      `- Daily Habits Completed: ${habitsCompletedToday}/${totalHabits || 4}`,
      `- Reinforcement Stars Earned: ${stars}\n`,

      `2. MOOD & SENSORY REGULATION PATTERNS:`,
      `- Energy States: ${entriesToSummarize.filter(e => e.energyLevel === 'calm').length} Calm/Regulated, ${entriesToSummarize.filter(e => e.energyLevel === 'high').length} High/Seeking, ${entriesToSummarize.filter(e => e.energyLevel === 'overstimulated').length} Overstimulated, ${entriesToSummarize.filter(e => e.energyLevel === 'low').length} Low/Tired`,
      `- Sleep Quality: ${entriesToSummarize.filter(e => e.sleepQuality === 'slept_well').length} Slept well, ${entriesToSummarize.filter(e => e.sleepQuality === 'restless').length} Restless / Fragmented`,
      `- Recent Mood Entries Logged: ${moodJournalEntries.length} reflection entry(ies)\n`,

      `3. REPORTED SENSORY TRIGGERS & CHALLENGES:`,
    ];

    if (Object.keys(challengeCounts).length === 0) {
      lines.push(`- No persistent triggers recorded during this period`);
    } else {
      Object.entries(challengeCounts).forEach(([trig, count]) => {
        lines.push(`- ${trig.replace(/_/g, ' ')}: ${count} time(s)`);
      });
    }

    lines.push(`\n4. TOP SUCCESSFUL COPING STRATEGIES & WINS:`);
    if (Object.keys(winCounts).length === 0) {
      lines.push(`- Steady progress maintained across visual schedule`);
    } else {
      Object.entries(winCounts).forEach(([win, count]) => {
        lines.push(`- ${win.replace(/_/g, ' ')}: ${count} time(s)`);
      });
    }

    // Real-Time Widget Mood Check-ins
    const widgetLogs = getCaregiverMoodCheckins();
    lines.push(`\n4b. REAL-TIME WIDGET MOOD CHECK-INS (DAILY FILE LOGS):`);
    if (widgetLogs.length === 0) {
      lines.push(`- No widget check-ins logged yet`);
    } else {
      widgetLogs.slice(0, 15).forEach((log) => {
        lines.push(`- [${new Date(log.timestamp).toLocaleDateString()}] ${log.formattedText}`);
      });
    }

    // Urgent Alerts Summary
    lines.push(`\n5. URGENT SOS & SENSORY ALERTS:`);
    const recentAlerts = alertsHistory.slice(0, 5);
    if (recentAlerts.length === 0) {
      lines.push(`- 0 emergency overload alerts triggered (safe and regulated)`);
    } else {
      recentAlerts.forEach((a) => {
        lines.push(`- [${new Date(a.timestamp).toLocaleDateString()}] ${a.label} (${a.location || 'Shared location'}) - Status: ${a.status || 'Resolved'}`);
      });
    }

    // Medication Adherence
    lines.push(`\n6. MEDICATION & PRESCRIPTION ADHERENCE:`);
    const activeMeds = medications.filter(m => m.active);
    if (activeMeds.length > 0) {
      lines.push(`- Active Prescriptions: ${activeMeds.map(m => `${m.name} (${m.dosage})`).join(', ')}`);
    } else {
      lines.push(`- No active prescription medications logged`);
    }

    // Hormonal Cycle & Sensory Insights
    if (cycle) {
      lines.push(`\n7. HORMONAL CYCLE & SENSORY RHYTHMS:`);
      lines.push(`- Current Cycle Rhythm: Day ${cycle.currentCycleDay} (${cycle.phaseLabel})`);
      lines.push(`- Sensory & Regulation Impact: ${cycle.sensoryInsight}`);
    }

    // 8. Day-by-Day Reflections & Clinical Notes
    lines.push(`\n8. DAY-BY-DAY REFLECTIONS & CLINICAL NOTES:`);
    if (entriesToSummarize.length === 0) {
      lines.push(`- No daily reflections recorded yet for this period.`);
    } else {
      entriesToSummarize.forEach((e) => {
        const dateStr = new Date(e.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
        const note = e.additionalNotes || e.notes || 'No notes logged';
        const rating = (e.overallDay || 'neutral').replace(/_/g, ' ');
        const energy = e.energyLevel || 'calm';
        lines.push(`- [${dateStr}] Overall: ${rating} | Energy: ${energy} | Note: "${note}"`);
      });
    }

    // 9. AAC & Communicative Fluency (SLP Metrics)
    lines.push(`\n9. AAC & COMMUNICATIVE FLUENCY (SLP METRICS):`);
    lines.push(`- Total Utterances Spoken: ${aacMetrics.totalUtterancesSpoken}`);
    lines.push(`- Total Words Recorded: ${aacMetrics.totalWordsRecorded}`);
    lines.push(`- Distinct Active Vocabulary: ${aacMetrics.distinctWordsCount} words`);
    lines.push(`- Mean Length of Utterance (MLU): ${aacMetrics.meanLengthOfUtterance} words/utterance`);
    lines.push(`- Vocabulary Diversity (TTR): ${aacMetrics.vocabularyDiversityPercent}%`);
    lines.push(`- Communicative Intent: ${aacMetrics.intentBreakdown.requestsPercent}% Requests, ${aacMetrics.intentBreakdown.socialPercent}% Social, ${aacMetrics.intentBreakdown.questionsPercent}% Questions, ${aacMetrics.intentBreakdown.refusalsPercent}% Boundaries/Refusals`);
    if (aacMetrics.topPhrases.length > 0) {
      lines.push(`- Top Spoken Phrases: ${aacMetrics.topPhrases.map((p) => `"${p.text}" (x${p.count})`).join(', ')}`);
    }

    lines.push(`\n==================================================`);
    lines.push(`Report generated via BeeYou.`);

    return lines.join('\n');
  };

  const handleCopyTherapistSummary = async () => {
    playChime('tap');
    const summaryText = generateTherapistSummary();
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedReport(true);
      playChime('complete');
      if (onShowNotification) {
        onShowNotification(t('Therapist summary copied to clipboard!'));
      }
      setTimeout(() => setCopiedReport(false), 3500);
    } catch {
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 3000);
    }
  };

  const getRatingBadgeStyle = (rating: string) => {
    switch (rating) {
      case 'great':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'good':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'okay':
        return 'bg-stone-100 text-stone-800 border-stone-300';
      case 'difficult':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'very_hard':
        return 'bg-rose-100 text-rose-900 border-rose-300';
      default:
        return 'bg-stone-100 text-stone-800 border-stone-300';
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in pb-10">
      {/* 1. CLEAN HEADER WITH FOCUSED TITLE & QUICK ACTIONS */}
      <div className="border-b border-stone-200 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {isAdult ? t('Daily Summary & Reflections') : t('Day-to-Day Summary')}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-900 border border-amber-300">
              {isPremium ? t('Unlimited') : t('7-Day Window')}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            {isAdult 
              ? t('Your daily routines, mood reflections, and executive wellness summaries.')
              : t('Daily routines, emotional reflections, and clinical milestone reports.')}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {/* Quick Log Reflection Button */}
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setShowRecollectionModal(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition active:scale-95"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{isAdult ? t('Log Daily Reflection') : t('Log Reflection')}</span>
          </button>

          {/* Quick Copy Report */}
          <button
            type="button"
            onClick={handleCopyTherapistSummary}
            className={`px-3.5 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition active:scale-95 ${
              copiedReport 
                ? 'bg-emerald-600 text-white' 
                : 'bg-stone-800 hover:bg-stone-900 text-white dark:bg-slate-700 dark:hover:bg-slate-600'
            }`}
            title={t('Copy clinical text report to clipboard')}
          >
            {copiedReport ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedReport ? t('Copied Report!') : t('Copy Report')}</span>
          </button>

          {/* Guide / Tour button */}
          {onStartTour && (
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                onStartTour();
              }}
              className="px-2.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center cursor-pointer border border-stone-200 dark:border-slate-700"
              title={t('Guide walkthrough')}
            >
              <span>{t('Guide')}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. THREE CLEAR SEGMENTED SUB-TABS + LESS INFO TOGGLE */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Segmented View Switcher */}
        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-2xl border border-stone-200/90 dark:border-slate-700">
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('today');
              playChime('tap');
            }}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === 'today'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>{t("Today's Overview")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSubTab('history');
              playChime('tap');
            }}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === 'history'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-blue-500" />
            <span>{t('Daily History')}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-stone-200 dark:bg-slate-700 font-bold ml-0.5">
              {sortedRecollections.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSubTab('trends');
              playChime('tap');
            }}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === 'trends'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
            <span>{t('Trends & Reports')}</span>
          </button>
        </div>

        {/* Less Info (Compact) Toggle */}
        <button
          type="button"
          onClick={() => {
            toggleCompactMode();
            playChime('tap');
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border self-end sm:self-auto ${
            isCompactMode
              ? 'bg-amber-100 text-amber-900 border-amber-300 font-black dark:bg-amber-950/80 dark:text-amber-200'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:bg-stone-50'
          }`}
          title={isCompactMode ? t('Switch to Detailed view') : t('Switch to Less Info (Compact) view')}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{isCompactMode ? t('Less Info (Active)') : t('Less Info')}</span>
        </button>
      </div>

      {/* ============================================================ */}
      {/* SUB-TAB 1: TODAY'S OVERVIEW                                  */}
      {/* ============================================================ */}
      {activeSubTab === 'today' && (
        <div className="space-y-4 animate-in fade-in">
          {/* Key Stat Cards (Glanceable 4-card grid) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border-2 border-stone-200/90 dark:border-slate-700 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-black uppercase tracking-wider">{t('Routines')}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {completedRoutinesCount} <span className="text-xs text-slate-400 font-bold">/ {routines.length || 1}</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {routines.length > 0 ? `${Math.round((completedRoutinesCount / routines.length) * 100)}% complete` : t('All routines ready')}
              </p>
            </div>

            <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border-2 border-stone-200/90 dark:border-slate-700 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-black uppercase tracking-wider">{t('Habits')}</span>
                <Activity className="w-4 h-4 text-blue-500" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {habitsCompletedToday} <span className="text-xs text-slate-400 font-bold">/ {totalHabits || 4}</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {totalHabits > 0 ? `${Math.round((habitsCompletedToday / totalHabits) * 100)}% adherence` : t('Daily habits')}
              </p>
            </div>

            <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border-2 border-stone-200/90 dark:border-slate-700 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-black uppercase tracking-wider">{t('Mood')}</span>
                <Sun className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1 capitalize truncate">
                {currentMood || t('Calm')}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {t('Current emotional state')}
              </p>
            </div>

            <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border-2 border-stone-200/90 dark:border-slate-700 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-[11px] font-black uppercase tracking-wider">{t('Energy & Sleep')}</span>
                <Moon className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1 capitalize truncate">
                {todayEntry?.energyLevel ? t(todayEntry.energyLevel) : t('Calm')}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                {todayEntry?.sleepQuality === 'slept_well' ? t('Slept well') : todayEntry?.sleepQuality === 'restless' ? t('Restless sleep') : t('Sleep logged nightly')}
              </p>
            </div>
          </div>

          {/* Today's Reflection Card */}
          {todayEntry ? (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border-2 border-amber-200/90 dark:border-amber-900/40 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 dark:border-slate-700/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center font-black text-amber-800 dark:text-amber-200 text-xs">
                    {t('Today')}
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-900 dark:text-white">
                      {t("Today's Reflection Entry")}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {new Date(todayEntry.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-black border capitalize ${getRatingBadgeStyle(todayEntry.overallDay)}`}>
                    {todayEntry.overallDay.replace('_', ' ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playChime('tap');
                      setShowRecollectionModal(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-slate-700 dark:hover:bg-slate-600 text-amber-800 dark:text-amber-200 text-xs font-bold transition cursor-pointer"
                  >
                    {t('Edit')}
                  </button>
                </div>
              </div>

              {/* Wins & Challenges */}
              {!isCompactMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {todayEntry.bestWin && (
                    <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-200">
                      <span className="font-black uppercase tracking-wider text-[10px] text-emerald-700 dark:text-emerald-400 block mb-0.5">
                        {t('Highlight & Win')}:
                      </span>
                      <span>{todayEntry.bestWin.replace(/_/g, ' ')}</span>
                    </div>
                  )}

                  {todayEntry.mainChallenge && todayEntry.mainChallenge !== 'none' && (
                    <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 text-amber-950 dark:text-amber-200">
                      <span className="font-black uppercase tracking-wider text-[10px] text-amber-700 dark:text-amber-400 block mb-0.5">
                        {t('Sensory / Transition Challenge')}:
                      </span>
                      <span>{todayEntry.mainChallenge.replace(/_/g, ' ')}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Personal Notes */}
              {Boolean(todayEntry.additionalNotes || todayEntry.notes) && (
                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                  <span className="font-bold text-slate-900 dark:text-white block mb-1 text-[11px] uppercase tracking-wider">
                    {isAdult ? t('Personal Reflection Notes') : t('Reflection Notes')}:
                  </span>
                  "{todayEntry.additionalNotes || todayEntry.notes}"
                </div>
              )}
            </div>
          ) : (
            <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 rounded-3xl p-6 border-2 border-amber-200/90 dark:border-amber-800/60 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-black text-sm text-amber-950 dark:text-amber-100 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>{t('No reflection logged yet for today')}</span>
                </h3>
                <p className="text-xs text-amber-900/80 dark:text-amber-300/80 font-medium max-w-lg">
                  {isAdult
                    ? t('Take 30 seconds this evening to record your energy level, wins, and sensory challenges.')
                    : t("Take 30 seconds to record today's energy level, favorite moments, and sensory challenges.")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  setShowRecollectionModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition active:scale-95 shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('Log Today’s Reflection')}</span>
              </button>
            </div>
          )}

          {/* Real-Time Home Screen Widget Mood Check-ins (Collapsed when in compact mode) */}
          {widgetMoodCheckins.length > 0 && !isCompactMode && (
            <div className="bg-stone-50/90 dark:bg-slate-800/80 rounded-2xl p-4 border border-stone-200 dark:border-slate-700 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    {t('Live Widget Quick Mood Check-ins')}
                  </h4>
                </div>
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {widgetMoodCheckins.length} {t('today')}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-0.5">
                {widgetMoodCheckins.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 shadow-2xs flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                    <span>{log.formattedText}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Print / Copy Exporter Strip */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-black text-slate-900 dark:text-white block">
                {t('Need to share today’s progress?')}
              </span>
              <p className="text-slate-500 dark:text-slate-400 font-medium">
                {t('Generate clean clinical summaries for therapists, teachers, or physicians.')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyTherapistSummary}
                className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedReport ? t('Copied!') : t('Copy Report')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  if (!isPremium) {
                    triggerUpgrade(t('Upgrade to BeeYou Plus to print doctor & IEP clinical progress reports!'));
                    return;
                  }
                  openPrintSchedule({ mode: 'iep-report' });
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t('Print Summary')}</span>
                {!isPremium && <Crown className="w-3 h-3 text-amber-300 ml-0.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SUB-TAB 2: DAILY HISTORY TIMELINE                            */}
      {/* ============================================================ */}
      {activeSubTab === 'history' && (
        <div className="space-y-4 animate-in fade-in">
          {/* History Period Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-stone-200 dark:border-slate-700">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">
                {t('Window')}:
              </span>
              <div className="inline-flex rounded-xl bg-stone-100 dark:bg-slate-900 p-0.5 border border-stone-200 dark:border-slate-700 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setFilterPeriod('7days');
                    playChime('tap');
                  }}
                  className={`px-3 py-1 rounded-lg transition ${
                    filterPeriod === '7days' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-black' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t('7 Days')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isPremium) {
                      triggerUpgrade(t('BeeYou Basic includes 7-day summaries. Upgrade to BeeYou Plus for 30-day and 90-day logs!'));
                      return;
                    }
                    setFilterPeriod('30days');
                    playChime('tap');
                  }}
                  className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                    filterPeriod === '30days' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-black' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>{t('30 Days')}</span>
                  {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-500" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isPremium) {
                      triggerUpgrade(t('BeeYou Basic includes 7-day summaries. Upgrade to BeeYou Plus for 30-day and 90-day logs!'));
                      return;
                    }
                    setFilterPeriod('90days');
                    playChime('tap');
                  }}
                  className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                    filterPeriod === '90days' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-black' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>{t('90 Days')}</span>
                  {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-500" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isPremium) {
                      triggerUpgrade(t('Upgrade to BeeYou Plus to unlock all-time history archives!'));
                      return;
                    }
                    setFilterPeriod('all');
                    playChime('tap');
                  }}
                  className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                    filterPeriod === 'all' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-black' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>{t('All Time')}</span>
                  {!isPremium && <Crown className="w-2.5 h-2.5 text-amber-500" />}
                </button>
              </div>
            </div>

            {displayedRecollections.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(t('Are you sure you want to remove all reflection entries? This will delete all saved data.'))) {
                    clearAllDailyRecollections();
                    if (onShowNotification) onShowNotification(t('Reflection history removed.'));
                  }
                }}
                className="px-2.5 py-1 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition border border-rose-200 dark:border-rose-900 cursor-pointer self-start sm:self-auto"
              >
                {t('Clear All')}
              </button>
            )}
          </div>

          {/* Entry Cards List */}
          {displayedRecollections.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center border-2 border-stone-200/80 dark:border-slate-700 shadow-xs">
              <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{t('No daily reflections recorded in this window.')}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                {t('Reflections recorded each evening will appear in this timeline automatically.')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedRecollections.map((entry) => {
                const entryDate = new Date(entry.date);
                const isToday = new Date().toDateString() === entryDate.toDateString();
                const isExpanded = Boolean(expandedEntryIds[entry.id]);

                return (
                  <div
                    key={entry.id}
                    className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-stone-200 dark:border-slate-700 shadow-2xs hover:border-amber-300 dark:hover:border-amber-600 transition space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center font-black text-amber-800 dark:text-amber-200 text-xs shrink-0">
                          {entryDate.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}
                        </div>
                        <div>
                          <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                            {isToday ? t('Today') : entryDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-2">
                            {t('Energy')}: {entry.energyLevel || 'Calm'} • {t('Sleep')}: {entry.sleepQuality === 'slept_well' ? t('Slept well') : t('Restless')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border capitalize ${getRatingBadgeStyle(entry.overallDay)}`}>
                          {entry.overallDay.replace('_', ' ')}
                        </span>

                        {isCompactMode && (
                          <button
                            type="button"
                            onClick={() => toggleEntryExpanded(entry.id)}
                            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            aria-label={isExpanded ? t('Collapse entry') : t('Expand entry')}
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            deleteDailyRecollection(entry.id);
                            if (onShowNotification) onShowNotification(t('Entry deleted'));
                          }}
                          title={t('Delete reflection')}
                          className="p-1 text-stone-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Detailed Content: Shown always in standard mode, or when expanded in compact mode */}
                    {(!isCompactMode || isExpanded) && (
                      <div className="space-y-2 pt-1 border-t border-stone-100 dark:border-slate-700/60 text-xs">
                        {/* Wins & Challenges */}
                        {(entry.bestWin || (entry.mainChallenge && entry.mainChallenge !== 'none')) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {entry.bestWin && (
                              <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-200">
                                <span className="font-black uppercase tracking-wider text-[10px] text-emerald-700 dark:text-emerald-400 block">
                                  {t('Win / Highlight')}:
                                </span>
                                <span>{entry.bestWin.replace(/_/g, ' ')}</span>
                              </div>
                            )}

                            {entry.mainChallenge && entry.mainChallenge !== 'none' && (
                              <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 text-amber-950 dark:text-amber-200">
                                <span className="font-black uppercase tracking-wider text-[10px] text-amber-700 dark:text-amber-400 block">
                                  {t('Sensory Challenge')}:
                                </span>
                                <span>{entry.mainChallenge.replace(/_/g, ' ')}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Notes */}
                        {Boolean(entry.additionalNotes || entry.notes) && (
                          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium">
                            <span className="font-bold text-slate-900 dark:text-white block text-[10px] uppercase tracking-wider mb-0.5">
                              {t('Notes')}:
                            </span>
                            "{entry.additionalNotes || entry.notes}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* SUB-TAB 3: TRENDS, CLINICAL & IEP REPORTS                    */}
      {/* ============================================================ */}
      {activeSubTab === 'trends' && (
        <div className="space-y-5 animate-in fade-in">
          {/* Clinical Banner & Exporter */}
          <div className="bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-blue-500/10 rounded-3xl p-5 border-2 border-blue-200/90 dark:border-blue-900/60 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {t('Clinical, Doctor & IEP Progress Trends')}
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium max-w-xl">
                {t('Long-term regulation patterns, sensory triggers, and visual schedule milestones prepared for medical and educational consultations.')}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyTherapistSummary}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-stone-50 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-stone-300 dark:border-slate-600 font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95 transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedReport ? t('Copied!') : t('Copy Text Report')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  if (!isPremium) {
                    triggerUpgrade(t('Upgrade to BeeYou Plus to print clinical Doctor & IEP progress reports!'));
                    return;
                  }
                  openPrintSchedule({ mode: 'iep-report' });
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t('Print IEP Report')}</span>
                {!isPremium && <Crown className="w-3 h-3 text-amber-300 ml-0.5" />}
              </button>
            </div>
          </div>

          {/* 4 Clinical Stat Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-blue-200 dark:border-slate-700 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Positive Regulation')}</span>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-0.5">
                {displayedRecollections.length > 0
                  ? Math.round((displayedRecollections.filter(e => e.overallDay === 'great' || e.overallDay === 'good').length / displayedRecollections.length) * 100)
                  : 100}%
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">{t('Calm & Regulated Days')}</span>
            </div>

            <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-blue-200 dark:border-slate-700 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Restful Sleep')}</span>
              <div className="text-xl sm:text-2xl font-black text-indigo-600 mt-0.5">
                {displayedRecollections.length > 0
                  ? Math.round((displayedRecollections.filter(e => e.sleepQuality === 'slept_well').length / displayedRecollections.length) * 100)
                  : 100}%
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">{t('Sleep Stability')}</span>
            </div>

            <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-blue-200 dark:border-slate-700 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Routine Adherence')}</span>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {routines.length > 0 ? Math.round((completedRoutinesCount / routines.length) * 100) : 100}%
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">{t('Schedules Finished')}</span>
            </div>

            <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-blue-200 dark:border-slate-700 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Prescriptions')}</span>
              <div className="text-xl sm:text-2xl font-black text-rose-600 mt-0.5">
                {medications.filter(m => m.active).length} {t('Active')}
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">{t('Medications Tracked')}</span>
            </div>
          </div>

          {/* AAC VISUAL GROWTH & IEP GOAL TRACKER (Cleanly placed in Trends) */}
          <CaregiverAacIepProgressCard onShowNotification={onShowNotification} />

          {/* MULTI-DAY STREAK & SENSORY REGULATION HEATMAP (Cleanly placed in Trends) */}
          <CaregiverAnalyticsHeatmap
            onShowNotification={onShowNotification}
            selectedWindow={filterPeriod === '30days' ? 30 : filterPeriod === '90days' ? 90 : 7}
            onWindowChange={(w) => {
              setFilterPeriod(w === 30 ? '30days' : w === 90 ? '90days' : '7days');
            }}
          />

          {/* Collapsible Raw Therapist Report Text Preview */}
          <div className="bg-stone-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-stone-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setShowReportPreview((prev) => !prev)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  {t('Formatted Clinical Text Report Preview')}
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-slate-500">
                <span>{showReportPreview ? t('Hide Text') : t('View Text')}</span>
                {showReportPreview ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showReportPreview && (
              <div className="pt-3 mt-3 border-t border-stone-200 dark:border-slate-700 space-y-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopyTherapistSummary}
                    className="text-xs font-black text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    {t('Copy Entire Report')}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-[11px] font-mono text-slate-800 dark:text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                  {generateTherapistSummary()}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
