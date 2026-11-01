import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  MessageSquare,
  TrendingUp,
  Download,
  Printer,
  Copy,
  Check,
  Award,
  Target,
  BarChart3,
  Calendar,
  Layers,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
  Info,
  X,
  FileText
} from 'lucide-react';
import { playChime } from '../../utils/audio';
import { t } from '../../services/translator';
import { getLocalDateKey } from '../../utils/dateHelper';
import {
  computeAacCommunicationMetrics,
  computeAacDailyTimeline,
  computeAacIepGoals,
  generateAacClinicalCsv,
  downloadAacClinicalCsv,
  formatAacSlpSummaryText,
  AacDailyDataPoint
} from '../../utils/aacAnalytics';

interface CaregiverAacIepProgressCardProps {
  onShowNotification?: (msg: string) => void;
}

export const CaregiverAacIepProgressCard: React.FC<CaregiverAacIepProgressCardProps> = ({
  onShowNotification,
}) => {
  const {
    favoriteSentences,
    childProfile,
    openPrintSchedule,
    isPremium,
    triggerUpgrade,
  } = useApp();

  const [timeWindow, setTimeWindow] = useState<7 | 30 | 90>(7);
  const [activeHoverPoint, setActiveHoverPoint] = useState<AacDailyDataPoint | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [exportedCsv, setExportedCsv] = useState(false);
  const [showGoalObjectives, setShowGoalObjectives] = useState(false);

  // Compute clinical metrics and timeline data
  const metrics = useMemo(() => {
    return computeAacCommunicationMetrics(favoriteSentences || []);
  }, [favoriteSentences]);

  const timelineData = useMemo(() => {
    return computeAacDailyTimeline(favoriteSentences || [], timeWindow);
  }, [favoriteSentences, timeWindow]);

  const iepGoals = useMemo(() => {
    return computeAacIepGoals(metrics);
  }, [metrics]);

  const childName = childProfile?.name || 'Child';

  // Calculate MLU peak and average for chart scaling
  const maxMluInTimeline = useMemo(() => {
    const maxVal = Math.max(...timelineData.map((d) => d.mlu), metrics.meanLengthOfUtterance, 3.5);
    return Math.ceil(maxVal * 1.2);
  }, [timelineData, metrics.meanLengthOfUtterance]);

  const maxUtterancesInTimeline = useMemo(() => {
    const maxVal = Math.max(...timelineData.map((d) => d.utterances), 5);
    return Math.ceil(maxVal * 1.25);
  }, [timelineData]);

  const handleCopySummary = async () => {
    const text = formatAacSlpSummaryText(childName, metrics);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      playChime('complete');
      onShowNotification?.(t('Clinical SLP summary copied to clipboard!'));
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      onShowNotification?.(t('Failed to copy to clipboard'));
    }
  };

  const handleExportCsv = () => {
    const csvContent = generateAacClinicalCsv(childName, metrics, timelineData, iepGoals);
    const dateStr = getLocalDateKey();
    const safeName = (childName || 'child').toLowerCase().replace(/[^a-z0-9]/g, '-');
    downloadAacClinicalCsv(`beeyou-aac-iep-progress-${safeName}-${dateStr}.csv`, csvContent);
    setExportedCsv(true);
    playChime('complete');
    onShowNotification?.(t('Clinical AAC CSV exported to device storage!'));
    setTimeout(() => setExportedCsv(false), 2500);
  };

  const handleOpenPrintReport = () => {
    playChime('tap');
    openPrintSchedule({ mode: 'iep-report' });
  };

  // SVG dimensions for MLU progression curve
  const chartWidth = 500;
  const chartHeight = 140;
  const paddingX = 25;
  const paddingY = 20;
  const innerWidth = chartWidth - paddingX * 2;
  const innerHeight = chartHeight - paddingY * 2;

  // Build SVG Path points for MLU curve
  const mluPoints = useMemo(() => {
    if (timelineData.length === 0) return [];
    return timelineData.map((point, index) => {
      const x = paddingX + (index / Math.max(timelineData.length - 1, 1)) * innerWidth;
      // Invert Y so highest MLU is at top
      const normalizedY = point.mlu / maxMluInTimeline;
      const y = chartHeight - paddingY - normalizedY * innerHeight;
      return { x, y, point };
    });
  }, [timelineData, maxMluInTimeline, innerWidth, innerHeight]);

  const mluPathD = useMemo(() => {
    if (mluPoints.length === 0) return '';
    return mluPoints.reduce((acc, curr, idx) => {
      if (idx === 0) return `M ${curr.x} ${curr.y}`;
      // Smooth cubic bezier or straight lines
      const prev = mluPoints[idx - 1];
      const cx1 = prev.x + (curr.x - prev.x) / 2;
      const cy1 = prev.y;
      const cx2 = prev.x + (curr.x - prev.x) / 2;
      const cy2 = curr.y;
      return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${curr.x} ${curr.y}`;
    }, '');
  }, [mluPoints]);

  const mluAreaD = useMemo(() => {
    if (mluPoints.length === 0) return '';
    const first = mluPoints[0];
    const last = mluPoints[mluPoints.length - 1];
    const baselineY = chartHeight - paddingY;
    return `${mluPathD} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
  }, [mluPoints, mluPathD]);

  // Target 3.0 MLU baseline line
  const targetMluY = chartHeight - paddingY - (3.0 / maxMluInTimeline) * innerHeight;

  return (
    <div className="bg-gradient-to-br from-emerald-500/10 via-[#FCF9F2] to-teal-500/10 rounded-3xl p-4 sm:p-6 border-2 border-emerald-300/80 shadow-xs space-y-6">
      {/* 1. Header with Title and Action Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-emerald-200/60 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-800 shadow-2xs shrink-0 mt-0.5">
            <MessageSquare className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-black text-lg sm:text-xl text-[#2D241E] leading-tight">
                {t('AAC Visual Growth & IEP Goal Tracker')}
              </h3>
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 uppercase tracking-wider">
                {t('Clinical SLP Analytics')}
              </span>
            </div>
            <p className="text-xs text-[#7A6C60] font-semibold mt-1">
              {t('Empirical progress curves for Mean Length of Utterance (MLU), vocabulary expansion, and IEP speech therapy benchmarks.')}
            </p>
          </div>
        </div>

        {/* Action Buttons: Export CSV, 1-Page Brief, Full Report, Copy SLP Summary */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition active:scale-95"
            title={t('Export full clinical progress metrics as an Excel / Google Sheets CSV')}
          >
            {exportedCsv ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Download className="w-3.5 h-3.5 text-emerald-700" />}
            <span>{exportedCsv ? t('Exported CSV!') : t('Export CSV')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playChime('tap');
              openPrintSchedule({ mode: 'iep-report', iepFormat: 'brief' });
            }}
            className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition active:scale-95"
            title={t('Open concise 1-page printable clinical brief for IEP meetings and doctors')}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{t('1-Page IEP Brief')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playChime('tap');
              openPrintSchedule({ mode: 'iep-report', iepFormat: 'full' });
            }}
            className="px-3 py-2 rounded-xl bg-white hover:bg-teal-50 text-teal-900 border border-teal-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition active:scale-95"
            title={t('Open comprehensive multi-page clinical review document')}
          >
            <Printer className="w-3.5 h-3.5 text-teal-700" />
            <span>{t('Full Report')}</span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className={`px-3 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition active:scale-95 ${
              copiedSummary
                ? 'bg-emerald-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
            title={t('Copy clinical progress note to clipboard for therapist EHRs')}
          >
            {copiedSummary ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSummary ? t('Copied SLP Note!') : t('Copy SLP Summary')}</span>
          </button>
        </div>
      </div>

      {/* 2. Executive Scorecards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-white border-2 border-emerald-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
              {t('Mean Length of Utterance')}
            </span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {metrics.meanLengthOfUtterance} <span className="text-xs font-bold text-stone-500">w/phrase</span>
          </div>
          <span className="text-[10px] font-semibold text-stone-500 block mt-0.5">
            {metrics.meanLengthOfUtterance >= 3.0 ? t('Multi-word mastery') : t('Emerging sentence builder')}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border-2 border-indigo-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800">
              {t('Total Utterances Spoken')}
            </span>
            <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-700 mt-1">
            {metrics.totalUtterancesSpoken}
          </div>
          <span className="text-[10px] font-semibold text-stone-500 block mt-0.5">
            {metrics.totalWordsRecorded} {t('total words voiced')}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border-2 border-amber-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-800">
              {t('Active Core Vocabulary')}
            </span>
            <Layers className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700 mt-1">
            {metrics.distinctWordsCount} <span className="text-xs font-bold text-stone-500">{t('words')}</span>
          </div>
          <span className="text-[10px] font-semibold text-stone-500 block mt-0.5">
            {t('Unique symbolic expressions')}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border-2 border-purple-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-purple-800">
              {t('Vocabulary Diversity')}
            </span>
            <Award className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-700 mt-1">
            {metrics.vocabularyDiversityPercent}%
          </div>
          <span className="text-[10px] font-semibold text-stone-500 block mt-0.5">
            {t('Type-Token Ratio (TTR)')}
          </span>
        </div>
      </div>

      {/* 3. Interactive Progression Visual Charts Area */}
      <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-4 sm:p-5 space-y-4 shadow-2xs">
        {/* Timeline Window Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            <h4 className="text-sm font-black text-stone-800">
              {t('Communicative Expressive Trajectory (MLU Curve)')}
            </h4>
          </div>

          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs font-bold self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setTimeWindow(7);
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                timeWindow === 7 ? 'bg-white shadow-xs text-emerald-800 font-black' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              7 {t('Days')}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimeWindow(30);
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                timeWindow === 30 ? 'bg-white shadow-xs text-emerald-800 font-black' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              30 {t('Days')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isPremium) {
                  triggerUpgrade(t('90-Day Quarterly Clinical History is a BeeYou Premium feature!'));
                  return;
                }
                setTimeWindow(90);
                playChime('tap');
              }}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                timeWindow === 90 ? 'bg-white shadow-xs text-emerald-800 font-black' : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              90 {t('Days')}
            </button>
          </div>
        </div>

        {/* SVG MLU Progression Curve */}
        <div className="relative pt-2">
          <div className="w-full overflow-x-auto">
            <div className="min-w-[420px]">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-36 sm:h-44 overflow-visible"
              >
                <defs>
                  <linearGradient id="mluAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Gridlines */}
                <line
                  x1={paddingX}
                  y1={paddingY}
                  x2={chartWidth - paddingX}
                  y2={paddingY}
                  stroke="#E2E8F0"
                  strokeDasharray="4 4"
                />
                <line
                  x1={paddingX}
                  y1={chartHeight / 2}
                  x2={chartWidth - paddingX}
                  y2={chartHeight / 2}
                  stroke="#E2E8F0"
                  strokeDasharray="4 4"
                />
                <line
                  x1={paddingX}
                  y1={chartHeight - paddingY}
                  x2={chartWidth - paddingX}
                  y2={chartHeight - paddingY}
                  stroke="#CBD5E1"
                  strokeWidth="1.5"
                />

                {/* Target 3.0 MLU Dotted Benchmark Line */}
                <line
                  x1={paddingX}
                  y1={targetMluY}
                  x2={chartWidth - paddingX}
                  y2={targetMluY}
                  stroke="#059669"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <text
                  x={chartWidth - paddingX}
                  y={targetMluY - 4}
                  textAnchor="end"
                  fill="#059669"
                  fontSize="8.5"
                  fontWeight="bold"
                >
                  IEP Target: 3.0 words/phrase
                </text>

                {/* Gradient area under MLU path */}
                {mluAreaD && (
                  <path d={mluAreaD} fill="url(#mluAreaGradient)" />
                )}

                {/* Main Stroke MLU Curve */}
                {mluPathD && (
                  <path
                    d={mluPathD}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Data Points */}
                {mluPoints.map(({ x, y, point }, idx) => {
                  const isHovered = activeHoverPoint?.date === point.date;
                  return (
                    <g key={point.date}>
                      <circle
                        cx={x}
                        cy={y}
                        r={isHovered ? 6 : 4}
                        fill={point.utterances > 0 ? '#10B981' : '#CBD5E1'}
                        stroke="#FFFFFF"
                        strokeWidth={isHovered ? 2.5 : 1.5}
                        className="cursor-pointer transition-all hover:scale-125"
                        onMouseEnter={() => setActiveHoverPoint(point)}
                        onTouchStart={() => setActiveHoverPoint(point)}
                      />
                      {/* Label under data point for 7-day view or spaced for 30-day */}
                      {(timeWindow === 7 || idx % Math.ceil(timeWindow / 7) === 0 || idx === mluPoints.length - 1) && (
                        <text
                          x={x}
                          y={chartHeight - 4}
                          textAnchor="middle"
                          fill="#64748B"
                          fontSize="8"
                          fontWeight="bold"
                        >
                          {point.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Active Data Point Inspection Card */}
          {activeHoverPoint && (
            <div className="mt-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center justify-between text-xs animate-in fade-in">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                <span className="font-black text-emerald-950">{activeHoverPoint.label} ({activeHoverPoint.shortDay}):</span>
                <span className="font-semibold text-emerald-800">
                  MLU: <strong>{activeHoverPoint.mlu}</strong> words • {activeHoverPoint.utterances} utterances • {activeHoverPoint.distinctWords} unique words
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveHoverPoint(null)}
                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Daily Communicative Volume Bar Chart */}
        <div className="pt-3 border-t border-stone-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-stone-600">
              {t('Daily Utterance Volume (Phrases Voiced)')}
            </span>
            <span className="text-[10px] text-stone-400 font-bold">
              {t('Peak Activity: ')} {Math.max(...timelineData.map((d) => d.utterances), 0)} {t('phrases')}
            </span>
          </div>

          <div className="grid grid-flow-col auto-cols-fr gap-1 sm:gap-2 items-end h-20 bg-stone-50 rounded-2xl p-2.5 border border-stone-200">
            {timelineData.map((day) => {
              const heightPct = Math.min(
                100,
                Math.max(10, Math.round((day.utterances / maxUtterancesInTimeline) * 100))
              );
              const hasActivity = day.utterances > 0;
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center h-full justify-end group relative cursor-pointer"
                  onClick={() => setActiveHoverPoint(day)}
                >
                  <div
                    style={{ height: `${hasActivity ? heightPct : 6}%` }}
                    className={`w-full max-w-[28px] rounded-t-md transition-all ${
                      hasActivity
                        ? 'bg-gradient-to-t from-emerald-600 to-teal-400 group-hover:brightness-110 shadow-2xs'
                        : 'bg-stone-200'
                    }`}
                  />
                  <span className="text-[7.5px] sm:text-[8.5px] font-bold text-stone-500 mt-1 truncate max-w-full">
                    {timeWindow <= 14 ? day.shortDay : day.date.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Communicative Functions & Intent Diversity Breakdown */}
      <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-4 sm:p-5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between border-b border-stone-100 pb-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-teal-600" />
            <h4 className="text-sm font-black text-stone-800">
              {t('Communicative Autonomy & Intent Distribution')}
            </h4>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
            {t('Prevents Prompt-Dependence')}
          </span>
        </div>

        {/* Intent Proportional Bar */}
        <div className="space-y-1.5">
          <div className="h-4 rounded-full overflow-hidden flex bg-stone-100 border border-stone-200">
            <div style={{ width: `${metrics.intentBreakdown.requestsPercent}%` }} className="bg-teal-500 transition-all" title="Requests" />
            <div style={{ width: `${metrics.intentBreakdown.questionsPercent}%` }} className="bg-blue-500 transition-all" title="Questions" />
            <div style={{ width: `${metrics.intentBreakdown.socialPercent}%` }} className="bg-purple-500 transition-all" title="Social" />
            <div style={{ width: `${metrics.intentBreakdown.commentsPercent}%` }} className="bg-amber-500 transition-all" title="Comments" />
            <div style={{ width: `${metrics.intentBreakdown.refusalsPercent}%` }} className="bg-rose-500 transition-all" title="Refusals" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
            <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200">
              <span className="text-[10px] font-black uppercase tracking-wider text-teal-900 block">{t('Requests (Mands)')}</span>
              <div className="text-lg font-black text-teal-700 mt-0.5">{metrics.intentBreakdown.requestsPercent}%</div>
              <span className="text-[9.5px] text-teal-800 font-medium">{t('Wants, needs & food')}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-900 block">{t('Questions')}</span>
              <div className="text-lg font-black text-blue-700 mt-0.5">{metrics.intentBreakdown.questionsPercent}%</div>
              <span className="text-[9.5px] text-blue-800 font-medium">{t('Where, what & who')}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200">
              <span className="text-[10px] font-black uppercase tracking-wider text-purple-900 block">{t('Social & Greetings')}</span>
              <div className="text-lg font-black text-purple-700 mt-0.5">{metrics.intentBreakdown.socialPercent}%</div>
              <span className="text-[9.5px] text-purple-800 font-medium">{t('Hello, thank you & bye')}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 block">{t('Comments (Tacts)')}</span>
              <div className="text-lg font-black text-amber-700 mt-0.5">{metrics.intentBreakdown.commentsPercent}%</div>
              <span className="text-[9.5px] text-amber-800 font-medium">{t('Descriptions & feel')}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-900 block">{t('Refusals (Protests)')}</span>
              <div className="text-lg font-black text-rose-700 mt-0.5">{metrics.intentBreakdown.refusalsPercent}%</div>
              <span className="text-[9.5px] text-rose-800 font-medium">{t('No, stop & all done')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. IEP Goal Tracking Benchmarks */}
      <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <div>
              <h4 className="text-sm sm:text-base font-black text-stone-800 flex items-center gap-2">
                <span>{t('Speech IEP Goal Benchmarks')}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                  {t('Special Education Standards')}
                </span>
              </h4>
              <p className="text-xs text-stone-500 font-medium mt-0.5">
                {t('Quantifiable objectives aligned with IDEA Part B and school district IEP documentation.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowGoalObjectives((v) => !v)}
            className="text-xs font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            <Info className="w-3.5 h-3.5 text-amber-600" />
            <span>{showGoalObjectives ? t('Hide Clinical Objectives') : t('View IEP Criteria')}</span>
          </button>
        </div>

        {/* Goals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {iepGoals.map((goal) => {
            const isMastered = goal.status === 'mastered';
            const isEmerging = goal.status === 'emerging';
            return (
              <div
                key={goal.id}
                className={`p-4 rounded-2xl border-2 transition-all ${
                  isMastered
                    ? 'bg-emerald-50/50 border-emerald-300'
                    : isEmerging
                    ? 'bg-amber-50/50 border-amber-300'
                    : 'bg-stone-50 border-stone-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h5 className="font-black text-xs sm:text-sm text-stone-900">
                      {t(goal.title)}
                    </h5>
                    <div className="text-xs text-stone-600 font-bold mt-0.5">
                      {t('Current')}: <strong className="text-stone-900">{goal.currentValue}</strong> / {t('Target')}: {goal.targetValue} {goal.unit}
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider shrink-0 border ${
                      isMastered
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : isEmerging
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-stone-200 text-stone-700 border-stone-300'
                    }`}
                  >
                    {isMastered ? t('Mastered') : isEmerging ? t('Emerging') : t('Developing')}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-stone-200 h-2.5 rounded-full overflow-hidden mt-3">
                  <div
                    style={{ width: `${goal.progressPercent}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      isMastered
                        ? 'bg-emerald-600'
                        : isEmerging
                        ? 'bg-amber-500'
                        : 'bg-stone-400'
                    }`}
                  />
                </div>

                {/* Full Clinical Objective Statement */}
                {showGoalObjectives && (
                  <p className="text-[11px] text-stone-600 font-medium italic mt-2.5 pt-2 border-t border-stone-200/60 leading-relaxed">
                    "{t(goal.clinicalObjective)}"
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
