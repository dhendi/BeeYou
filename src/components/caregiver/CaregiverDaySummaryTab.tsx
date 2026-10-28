import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Trash2, Printer, FileText, Crown, TrendingUp, Activity, ShieldCheck, HeartPulse, MessageSquare, Copy, BarChart3, BookOpen } from 'lucide-react';
import { t } from '../../services/translator';
import { playChime } from '../../utils/audio';
import { getAlertHistory } from '../../services/caregiverSync';
import { DailyRecollectionEntry, MoodJournalEntry } from '../../types';
import { computeAacCommunicationMetrics, formatAacSlpSummaryText } from '../../utils/aacAnalytics';

interface CaregiverDaySummaryTabProps {
  onShowNotification?: (msg: string) => void;
  onStartTour?: () => void;
}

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
  } = useApp();

  const habitsCompletedToday = habits.filter((h) => h.completedToday).length;
  const totalHabits = habits.length;
  const stars = earnedStickers.length;
  const completedRoutinesCount = routines.filter((r) => r.steps.length > 0 && r.steps.every((s) => s.completed)).length;

  const [copiedReport, setCopiedReport] = useState(false);
  const [copiedSlpReport, setCopiedSlpReport] = useState(false);
  const [filterPeriod, setFilterPeriod] = useState<'today' | '7days' | '30days' | '90days' | 'all'>('7days');

  const aacMetrics = useMemo(() => {
    return computeAacCommunicationMetrics(favoriteSentences);
  }, [favoriteSentences]);

  const handleCopySlpSummary = async () => {
    try {
      const summaryText = formatAacSlpSummaryText(childProfile.name || 'Child', aacMetrics);
      await navigator.clipboard.writeText(summaryText);
      setCopiedSlpReport(true);
      playChime('complete');
      if (onShowNotification) {
        onShowNotification(t('SLP communication summary copied to clipboard!'));
      }
      setTimeout(() => setCopiedSlpReport(false), 3500);
    } catch {
      setCopiedSlpReport(true);
      setTimeout(() => setCopiedSlpReport(false), 3000);
    }
  };

  // Compute 7-day limit vs 30/90 days for BeeYou Plus
  const sortedRecollections = useMemo(() => {
    return [...dailyRecollections].sort((a, b) => b.timestamp - a.timestamp);
  }, [dailyRecollections]);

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
    const childName = childProfile.name || 'Child';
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
      : 'Routines logged on child device';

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
      `Child: ${childName} | Date Generated: ${new Date().toLocaleDateString()}`,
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
    lines.push(`Report generated via BeeYou Caregiver Hub.`);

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
      // Fallback
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 3000);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-10">
      {/* Header */}
      <div className="border-b border-stone-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              <span>{t('Day-to-Day Summary & Mood Hub')}</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300">
              {isPremium ? t('Unlimited History') : t('Past 7 Days')}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            {t('Daily schedule progress, emotional reflections, and 1-tap therapist clinical report.')}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setShowRecollectionModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center justify-center cursor-pointer shadow-sm transition active:scale-95"
          >
            <span>{t('Log Daily Reflection')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playChime('tap');
              if (!isPremium) {
                triggerUpgrade(t('BeeYou Basic includes Today and 7-day summaries. Upgrade to BeeYou Plus to print or export clinical Doctor, Therapist & IEP Progress Reports with 30-day and 90-day trend analytics!'));
                return;
              }
              openPrintSchedule({ mode: 'iep-report' });
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-1.5 justify-center cursor-pointer shadow-sm transition active:scale-95"
            title={t('Print Doctor / IEP Report')}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t('Print Doctor / IEP Report')}</span>
            {!isPremium && <Crown className="w-3 h-3 text-amber-950 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={handleCopyTherapistSummary}
            className={`px-4 py-2 rounded-xl font-black text-xs flex items-center justify-center cursor-pointer shadow-sm transition active:scale-95 ${
              copiedReport 
                ? 'bg-emerald-600 text-white' 
                : 'bg-stone-800 hover:bg-stone-900 text-white'
            }`}
          >
            <span>{copiedReport ? t('Copied Report!') : t('Copy Therapist Summary')}</span>
          </button>

          {onStartTour && (
            <button
              type="button"
              onClick={() => {
                playChime('tap');
                onStartTour();
              }}
              className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer shadow-2xs border border-stone-200"
            >
              <span>{t('Guide')}</span>
            </button>
          )}
        </div>
      </div>

      {/* TODAY'S LIVE SNAPSHOT CARD */}
      <section className="bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 rounded-3xl p-5 border-2 border-amber-200/90 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="font-black text-sm text-amber-950 uppercase tracking-wider">
            <span>{t("Today's Snapshot for")} {childProfile.name || 'Child'}</span>
          </div>
          <span className="text-xs font-bold text-slate-500">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-white/90 rounded-2xl border border-amber-200 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Habits Done')}</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              {habitsCompletedToday} / {totalHabits || 4}
            </div>
          </div>

          <div className="p-3 bg-white/90 rounded-2xl border border-amber-200 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Routines Finished')}</span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              {completedRoutinesCount} / {routines.length || 1}
            </div>
          </div>

          <div className="p-3 bg-white/90 rounded-2xl border border-amber-200 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Stars Earned')}</span>
            <div className="text-xl sm:text-2xl font-black text-amber-600 mt-0.5">
              {stars}
            </div>
          </div>

          <div className="p-3 bg-white/90 rounded-2xl border border-amber-200 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Current Mood')}</span>
            <div className="text-lg sm:text-xl font-black text-slate-900 mt-0.5 capitalize truncate">
              {currentMood || t('Calm')}
            </div>
          </div>
        </div>
      </section>

      {/* AAC COMMUNICATOR GROWTH & SLP FLUENCY HUB */}
      <section className="bg-gradient-to-br from-emerald-500/10 via-[#FCF9F2] to-amber-500/10 rounded-3xl p-5 border-2 border-emerald-300/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-200/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-800 shadow-2xs">
              <MessageSquare className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg text-[#2D241E] leading-tight flex items-center gap-2">
                <span>{t("AAC Communicator Growth & SLP Fluency")}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 uppercase tracking-wider">
                  {t("Clinical Metrics")}
                </span>
              </h3>
              <p className="text-xs text-[#7A6C60] font-semibold mt-0.5">
                {t("Mean length of utterance (MLU), vocabulary diversity, and communicative functions tracking.")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopySlpSummary}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition active:scale-95 self-start sm:self-auto ${
              copiedSlpReport
                ? 'bg-emerald-600 text-white'
                : 'bg-white hover:bg-emerald-50 text-emerald-950 border border-emerald-300'
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedSlpReport ? t("Copied SLP Summary!") : t("Copy SLP Note")}</span>
          </button>
        </div>

        {/* 4 Core Clinical Metrics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="p-3 bg-white/95 rounded-2xl border border-emerald-200/80 shadow-2xs">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t("MLU (Mean Length)")}
            </span>
            <div className="text-xl sm:text-2xl font-black text-emerald-800 mt-0.5">
              {aacMetrics.meanLengthOfUtterance} <span className="text-xs font-semibold text-slate-500">words</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
              {t("Avg words / utterance")}
            </span>
          </div>

          <div className="p-3 bg-white/95 rounded-2xl border border-emerald-200/80 shadow-2xs">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t("Active Vocabulary")}
            </span>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              {aacMetrics.distinctWordsCount} <span className="text-xs font-semibold text-slate-500">{t("distinct")}</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
              {aacMetrics.totalWordsRecorded} {t("total uses recorded")}
            </span>
          </div>

          <div className="p-3 bg-white/95 rounded-2xl border border-emerald-200/80 shadow-2xs">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t("Vocabulary Diversity")}
            </span>
            <div className="text-xl sm:text-2xl font-black text-indigo-700 mt-0.5">
              {aacMetrics.vocabularyDiversityPercent}%
            </div>
            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
              {t("Type-Token Ratio (TTR)")}
            </span>
          </div>

          <div className="p-3 bg-white/95 rounded-2xl border border-emerald-200/80 shadow-2xs">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t("Total Utterances")}
            </span>
            <div className="text-xl sm:text-2xl font-black text-amber-700 mt-0.5">
              {aacMetrics.totalUtterancesSpoken}
            </div>
            <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
              {t("Spoken sentences logged")}
            </span>
          </div>
        </div>

        {/* Communicative Functions & Intent Breakdown */}
        <div className="p-4 bg-white/90 rounded-2xl border border-emerald-200/70 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#2D241E] uppercase tracking-wider">
              {t("Communicative Functions & Intent Breakdown")}
            </span>
            <span className="text-[11px] text-[#7A6C60] font-semibold">
              {t("Based on spoken sentences")}
            </span>
          </div>

          <div className="space-y-2">
            {[
              { label: 'Requests & Wants (Mands)', pct: aacMetrics.intentBreakdown.requestsPercent, barClass: 'bg-amber-500' },
              { label: 'Social Greetings & Connections', pct: aacMetrics.intentBreakdown.socialPercent, barClass: 'bg-emerald-500' },
              { label: 'Inquiries & Questions', pct: aacMetrics.intentBreakdown.questionsPercent, barClass: 'bg-sky-500' },
              { label: 'Autonomy & Boundary Refusals', pct: aacMetrics.intentBreakdown.refusalsPercent, barClass: 'bg-rose-500' },
              { label: 'Comments & Declaratives', pct: aacMetrics.intentBreakdown.commentsPercent, barClass: 'bg-purple-500' },
            ].map((intent) => (
              <div key={intent.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#4A3E34]">{t(intent.label)}</span>
                  <span className="font-black text-[#2D241E]">{intent.pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className={`h-full ${intent.barClass} rounded-full transition-all duration-500`}
                    style={{ width: `${Math.max(intent.pct, 2)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Spoken Phrases Preview */}
        {aacMetrics.topPhrases.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-black text-[#2D241E] uppercase tracking-wider block">
              {t("Most Spoken Phrases")}
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {aacMetrics.topPhrases.map((phrase, idx) => (
                <div
                  key={idx}
                  className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-[#2D241E] flex items-center gap-1.5 shadow-2xs"
                >
                  <span className="text-emerald-700 font-black">#{idx + 1}</span>
                  <span>&quot;{phrase.text}&quot;</span>
                  <span className="px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-900 text-[10px] font-black">
                    x{phrase.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* FILTER & HISTORY CONTROL */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">{t('Viewing')}:</span>
          <div className="inline-flex rounded-xl bg-stone-100 p-1 border border-stone-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setFilterPeriod('today');
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-lg transition ${
                filterPeriod === 'today' ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('Today')}
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterPeriod('7days');
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-lg transition ${
                filterPeriod === '7days' ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('Past 7 Days')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade(t('BeeYou Basic includes Today and 7-day summaries. Upgrade to BeeYou Plus to unlock 30-day and 90-day trend analytics and clinical IEP report exports!'));
                  return;
                }
                setFilterPeriod('30days');
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                filterPeriod === '30days' ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{t('Past 30 Days')}</span>
              {!isPremium && <Crown className="w-3 h-3 text-amber-500" />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade(t('BeeYou Basic includes Today and 7-day summaries. Upgrade to BeeYou Plus to unlock 30-day and 90-day trend analytics and clinical IEP report exports!'));
                  return;
                }
                setFilterPeriod('90days');
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                filterPeriod === '90days' ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{t('Past 90 Days')}</span>
              {!isPremium && <Crown className="w-3 h-3 text-amber-500" />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade(t('BeeYou Basic includes Today and 7-day summaries. Upgrade to BeeYou Plus to unlock unlimited history archives and clinical IEP report exports!'));
                  return;
                }
                setFilterPeriod('all');
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                filterPeriod === 'all' ? 'bg-white text-slate-900 shadow-2xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{t('All History')}</span>
              {!isPremium && <Crown className="w-3 h-3 text-amber-500" />}
            </button>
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
              className="px-3 py-1 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition border border-rose-200 cursor-pointer"
            >
              {t('Remove All')}
            </button>
          )}
        </div>

        {!isPremium && (
          <button
            type="button"
            onClick={() => triggerUpgrade(t('BeeYou Basic includes Today and 7-day summaries. Upgrade to BeeYou Plus to unlock 30-day and 90-day trend analytics and clinical IEP report exports!'))}
            className="text-xs font-bold text-amber-700 hover:text-amber-800 self-start sm:self-auto cursor-pointer"
          >
            <span>{t('Regular plan: Past 7 days only. Tap for 30/90-day trends.')}</span>
          </button>
        )}
      </div>

      {/* 30-Day & 90-Day Clinical & IEP Progress Trends Section */}
      {isPremium ? (
        <section className="bg-linear-to-r from-blue-500/10 via-indigo-500/5 to-blue-500/10 rounded-3xl p-5 border-2 border-blue-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-2xs">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {t('Clinical, Doctor & IEP Progress Trends')} ({filterPeriod === '30days' ? t('30 Days') : filterPeriod === '90days' ? t('90 Days') : filterPeriod === 'all' ? t('All History') : t('7 Days')})
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {t('Multi-week behavioral regulation, sensory triggers, and visual schedule milestone patterns.')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  openPrintSchedule({ mode: 'iep-report' });
                }}
                className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t('Print IEP Report')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-white/95 rounded-2xl border border-blue-200 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Positive Regulation')}</span>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-0.5">
                {displayedRecollections.length > 0
                  ? Math.round((displayedRecollections.filter(e => e.overallDay === 'great' || e.overallDay === 'good').length / displayedRecollections.length) * 100)
                  : 100}%
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">{t('Calm & Regulated Days')}</span>
            </div>

            <div className="p-3 bg-white/95 rounded-2xl border border-blue-200 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Restful Sleep')}</span>
              <div className="text-xl sm:text-2xl font-black text-indigo-600 mt-0.5">
                {displayedRecollections.length > 0
                  ? Math.round((displayedRecollections.filter(e => e.sleepQuality === 'slept_well').length / displayedRecollections.length) * 100)
                  : 100}%
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">{t('Consistent Sleep Stability')}</span>
            </div>

            <div className="p-3 bg-white/95 rounded-2xl border border-blue-200 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Routine Adherence')}</span>
              <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                {routines.length > 0 ? Math.round((completedRoutinesCount / routines.length) * 100) : 100}%
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">{t('Visual Schedules Finished')}</span>
            </div>

            <div className="p-3 bg-white/95 rounded-2xl border border-blue-200 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">{t('Prescriptions')}</span>
              <div className="text-xl sm:text-2xl font-black text-rose-600 mt-0.5">
                {medications.filter(m => m.active).length} {t('Active')}
              </div>
              <span className="text-[10px] text-slate-400 font-semibold">{t('Medication Logs Tracked')}</span>
            </div>
          </div>
        </section>
      ) : (
        <div className="bg-linear-to-r from-amber-500/10 via-amber-400/5 to-amber-500/10 rounded-3xl p-5 border-2 border-amber-300 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-amber-950 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-amber-600" />
                {t('Doctor, Therapist & IEP Progress Trends (30-Day & 90-Day)')}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-200 text-amber-900 border border-amber-300">
                Plus
              </span>
            </div>
            <p className="text-xs text-amber-900 font-medium max-w-xl">
              {t('Free plan includes Today and 7-day logs. Upgrade to BeeYou Plus to unlock 30-day and 90-day clinical trend analytics and 1-tap printable progress reports for your pediatrician and IEP team.')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerUpgrade(t('Upgrade to BeeYou Plus to unlock 30-day and 90-day trend analytics and printable Doctor/IEP reports!'))}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition shrink-0"
          >
            <Crown className="w-3.5 h-3.5" />
            <span>{t('Unlock Trends with Plus')}</span>
          </button>
        </div>
      )}

      {/* TIMELINE LIST OF DAY-TO-DAY ENTRIES */}
      <section className="space-y-3.5">
        {displayedRecollections.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border-2 border-stone-200/80 shadow-xs">
            <p className="text-sm font-bold text-slate-700">{t('No daily reflections recorded yet.')}</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {t('Evening reflections, mood check-ins, and sensory wins recorded on the tablet will appear here automatically.')}
            </p>
          </div>
        ) : (
          displayedRecollections.map((entry) => {
            const entryDate = new Date(entry.date);
            const isToday = new Date().toDateString() === entryDate.toDateString();

            const ratingClass = 
              entry.overallDay === 'great' ? 'bg-emerald-100 text-emerald-900 border-emerald-300' :
              entry.overallDay === 'good' ? 'bg-blue-100 text-blue-900 border-blue-300' :
              entry.overallDay === 'okay' ? 'bg-stone-100 text-stone-800 border-stone-300' :
              entry.overallDay === 'difficult' ? 'bg-amber-100 text-amber-900 border-amber-300' :
              'bg-rose-100 text-rose-900 border-rose-300';

            return (
              <div
                key={entry.id}
                className="bg-white rounded-3xl p-5 border-2 border-stone-200/80 shadow-xs hover:border-amber-300 transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center font-black text-amber-800 text-xs">
                      {entryDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </div>
                    <div>
                      <span className="font-black text-sm text-slate-900">
                        {isToday ? t('Today') : entryDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                      </span>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {t('Energy')}: {entry.energyLevel || 'Calm'} • {t('Sleep')}: {entry.sleepQuality === 'slept_well' ? t('Slept well') : t('Restless')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className={`px-3 py-1 rounded-full text-xs font-black border capitalize ${ratingClass}`}>
                      {entry.overallDay.replace('_', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        deleteDailyRecollection(entry.id);
                        if (onShowNotification) onShowNotification(t('Entry deleted'));
                      }}
                      title={t('Delete reflection')}
                      className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Wins & Challenges */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {entry.bestWin && (
                    <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-emerald-950">
                      <span className="font-black uppercase tracking-wider text-[10px] text-emerald-700 block mb-0.5">
                        {t('Highlights & Win')}:
                      </span>
                      <span>{entry.bestWin.replace(/_/g, ' ')}</span>
                    </div>
                  )}

                  {entry.mainChallenge && entry.mainChallenge !== 'none' && (
                    <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-950">
                      <span className="font-black uppercase tracking-wider text-[10px] text-amber-700 block mb-0.5">
                        {t('Sensory / Transition Challenge')}:
                      </span>
                      <span>{entry.mainChallenge.replace(/_/g, ' ')}</span>
                    </div>
                  )}
                </div>

                {/* Personal Notes / Reflection */}
                {Boolean(entry.additionalNotes || entry.notes) && (
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-slate-700 font-medium leading-relaxed">
                    <span className="font-bold text-slate-900 block mb-1 text-[11px] uppercase tracking-wider">
                      {t('Caregiver / Child Reflection')}:
                    </span>
                    "{entry.additionalNotes || entry.notes}"
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {/* QUICK PREVIEW OF THERAPIST SUMMARY */}
      <section className="bg-stone-50 rounded-3xl p-5 border-2 border-stone-200/90 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-black text-xs uppercase tracking-wider text-slate-700">
              {t('Preview: Formatted Therapist Clinical Report')}
            </h4>
          </div>
          <button
            type="button"
            onClick={handleCopyTherapistSummary}
            className="text-xs font-black text-amber-700 hover:text-amber-800 cursor-pointer"
          >
            <span>{t('Copy Entire Report')}</span>
          </button>
        </div>

        <pre className="p-4 rounded-2xl bg-white border border-stone-200 text-[11px] font-mono text-slate-800 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
          {generateTherapistSummary()}
        </pre>
      </section>
    </div>
  );
};
