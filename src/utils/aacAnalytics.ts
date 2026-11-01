import { FavoriteSentence } from '../types';
import { getSmartFlowFrequencyStats } from './smartFlowFrequency';
import { getLocalDateKey } from './dateHelper';

export interface AacCommunicationMetrics {
  totalUtterancesSpoken: number;
  totalWordsRecorded: number;
  distinctWordsCount: number;
  meanLengthOfUtterance: number; // MLU
  vocabularyDiversityPercent: number; // Type-Token Ratio
  intentBreakdown: {
    requestsPercent: number; // Wants/Needs
    questionsPercent: number; // Questions/Inquiries
    refusalsPercent: number; // Boundaries/Refusals
    socialPercent: number; // Social/Greetings
    commentsPercent: number; // Descriptions/Thoughts
  };
  topPhrases: Array<{ text: string; count: number; lastUsedAt?: string }>;
  topWords: Array<{ word: string; count: number }>;
  lastSpokenText?: string;
  lastSpokenAt?: string;
}

/**
 * Computes clinical AAC communication metrics (MLU, Type-Token Ratio, Communicative Intent)
 * for caregivers and Speech-Language Pathologists (SLPs).
 */
export function computeAacCommunicationMetrics(
  favoriteSentences: FavoriteSentence[] = []
): AacCommunicationMetrics {
  const freqStats = getSmartFlowFrequencyStats();

  let totalUtterances = 0;
  let totalWordsInUtterances = 0;

  // Track intent counts
  let requestsCount = 0;
  let questionsCount = 0;
  let refusalsCount = 0;
  let socialCount = 0;
  let commentsCount = 0;

  const requestKeywords = ['want', 'need', 'eat', 'drink', 'more', 'play', 'help', 'give', 'get'];
  const questionKeywords = ['where', 'what', 'who', 'why', 'when', 'how', 'can i', '?'];
  const refusalKeywords = ['no', 'stop', "don't", 'not', "can't", 'hate', 'bad', 'all done', 'finish'];
  const socialKeywords = ['please', 'thank you', 'hello', 'hi', 'bye', 'goodbye', 'yes', 'sorry', 'good'];

  const sortedSentences = [...favoriteSentences].sort((a, b) => {
    const timeA = a.lastUsedAt ? new Date(a.lastUsedAt).getTime() : 0;
    const timeB = b.lastUsedAt ? new Date(b.lastUsedAt).getTime() : 0;
    return timeB - timeA;
  });

  for (const fav of sortedSentences) {
    const count = Math.max(fav.usageCount || 1, 1);
    totalUtterances += count;

    const words = (fav.text || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    totalWordsInUtterances += words.length * count;

    const lower = (fav.text || '').toLowerCase();

    if (refusalKeywords.some((k) => lower.includes(k))) {
      refusalsCount += count;
    } else if (questionKeywords.some((k) => lower.includes(k))) {
      questionsCount += count;
    } else if (requestKeywords.some((k) => lower.includes(k))) {
      requestsCount += count;
    } else if (socialKeywords.some((k) => lower.includes(k))) {
      socialCount += count;
    } else {
      commentsCount += count;
    }
  }

  // Mean Length of Utterance (MLU)
  const mlu = totalUtterances > 0
    ? Math.round((totalWordsInUtterances / totalUtterances) * 10) / 10
    : 1.0;

  // Fallback word count if favoriteSentences is empty
  const effectiveTotalWords = Math.max(freqStats.totalWordsRecorded, totalWordsInUtterances, 1);
  const effectiveDistinctWords = Math.max(freqStats.distinctWordsCount, 1);

  // Type-Token Ratio (TTR)
  const diversityPercent = Math.min(
    100,
    Math.round((effectiveDistinctWords / effectiveTotalWords) * 100)
  );

  const grandIntentTotal = Math.max(
    requestsCount + questionsCount + refusalsCount + socialCount + commentsCount,
    1
  );

  const topPhrases = sortedSentences
    .map((s) => ({
      text: s.text,
      count: s.usageCount || 1,
      lastUsedAt: s.lastUsedAt,
    }))
    .slice(0, 5);

  const lastSpoken = sortedSentences[0];

  return {
    totalUtterancesSpoken: totalUtterances,
    totalWordsRecorded: freqStats.totalWordsRecorded || totalWordsInUtterances,
    distinctWordsCount: freqStats.distinctWordsCount,
    meanLengthOfUtterance: mlu,
    vocabularyDiversityPercent: diversityPercent,
    intentBreakdown: {
      requestsPercent: Math.round((requestsCount / grandIntentTotal) * 100),
      questionsPercent: Math.round((questionsCount / grandIntentTotal) * 100),
      refusalsPercent: Math.round((refusalsCount / grandIntentTotal) * 100),
      socialPercent: Math.round((socialCount / grandIntentTotal) * 100),
      commentsPercent: Math.round((commentsCount / grandIntentTotal) * 100),
    },
    topPhrases,
    topWords: freqStats.topWords.slice(0, 8),
    lastSpokenText: lastSpoken?.text,
    lastSpokenAt: lastSpoken?.lastUsedAt,
  };
}

/**
 * Formats a clean clinical SLP text summary for progress notes, IEP meetings, and clinic visits.
 */
export function formatAacSlpSummaryText(
  childName: string,
  metrics: AacCommunicationMetrics
): string {
  const parts: string[] = [];

  parts.push(`=== AAC & COMMUNICATIVE FLUENCY REPORT ===`);
  parts.push(`Communicator: ${childName}`);
  parts.push(`Generated: ${new Date().toLocaleDateString()}`);
  parts.push(``);
  parts.push(`--- Clinical Metrics ---`);
  parts.push(`- Total Utterances Spoken: ${metrics.totalUtterancesSpoken}`);
  parts.push(`- Total Words Spoken: ${metrics.totalWordsRecorded}`);
  parts.push(`- Distinct Active Vocabulary: ${metrics.distinctWordsCount} unique words`);
  parts.push(`- Mean Length of Utterance (MLU): ${metrics.meanLengthOfUtterance} words/utterance`);
  parts.push(`- Vocabulary Diversity (TTR): ${metrics.vocabularyDiversityPercent}%`);
  parts.push(``);
  parts.push(`--- Communicative Functions & Intent Breakdown ---`);
  parts.push(`- Requests & Wants (Mands): ${metrics.intentBreakdown.requestsPercent}%`);
  parts.push(`- Social & Greetings: ${metrics.intentBreakdown.socialPercent}%`);
  parts.push(`- Inquiries & Questions: ${metrics.intentBreakdown.questionsPercent}%`);
  parts.push(`- Autonomy & Boundary Refusals: ${metrics.intentBreakdown.refusalsPercent}%`);
  parts.push(`- Comments & Declaratives: ${metrics.intentBreakdown.commentsPercent}%`);
  parts.push(``);

  if (metrics.topPhrases.length > 0) {
    parts.push(`--- Top Spoken Phrases ---`);
    metrics.topPhrases.forEach((p, idx) => {
      parts.push(`${idx + 1}. "${p.text}" (Spoken ${p.count} times)`);
    });
    parts.push(``);
  }

  if (metrics.topWords.length > 0) {
    parts.push(`--- Highest Frequency Words ---`);
    parts.push(metrics.topWords.map((w) => `${w.word} (${w.count})`).join(', '));
    parts.push(``);
  }

  return parts.join('\n');
}

export interface AacDailyDataPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "Oct 27"
  shortDay: string; // e.g. "Mon"
  utterances: number;
  words: number;
  mlu: number;
  distinctWords: number;
}

export interface AacIepGoal {
  id: string;
  title: string;
  clinicalObjective: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  status: 'mastered' | 'emerging' | 'developing';
  progressPercent: number;
  category: 'mlu' | 'vocabulary' | 'functions' | 'refusal';
}

/**
 * Computes daily communicative metrics (utterances, MLU, word count) across a rolling window
 * (7, 30, or 90 days) for visual SVG graphing and clinical IEP tracking.
 */
export function computeAacDailyTimeline(
  favoriteSentences: FavoriteSentence[] = [],
  daysCount: number = 7
): AacDailyDataPoint[] {
  const result: AacDailyDataPoint[] = [];
  const now = new Date();

  // Create date map for the past N days
  const dateMap = new Map<
    string,
    { utterances: number; words: number; wordSet: Set<string> }
  >();

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const dateStr = getLocalDateKey(d);
    dateMap.set(dateStr, { utterances: 0, words: 0, wordSet: new Set<string>() });
  }

  // Populate from favoriteSentences
  for (const fav of favoriteSentences) {
    const dateKey = fav.lastUsedAt
      ? getLocalDateKey(new Date(fav.lastUsedAt))
      : '';

    const words = (fav.text || '').trim().split(/\s+/).filter(Boolean);
    const count = Math.max(fav.usageCount || 1, 1);

    if (dateMap.has(dateKey)) {
      const entry = dateMap.get(dateKey)!;
      entry.utterances += count;
      entry.words += words.length * count;
      words.forEach((w) => entry.wordSet.add(w.toLowerCase()));
    }
  }

  // Convert to array
  for (const [dateStr, entry] of dateMap.entries()) {
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const label = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const shortDay = dateObj.toLocaleDateString(undefined, { weekday: 'short' });

    const mlu = entry.utterances > 0
      ? Math.round((entry.words / entry.utterances) * 10) / 10
      : 0;

    result.push({
      date: dateStr,
      label,
      shortDay,
      utterances: entry.utterances,
      words: entry.words,
      mlu,
      distinctWords: entry.wordSet.size,
    });
  }

  return result;
}

/**
 * Evaluates clinical AAC progress against standard pediatric IEP benchmarks.
 */
export function computeAacIepGoals(
  metrics: AacCommunicationMetrics,
  customTargets?: { mluTarget?: number; vocabTarget?: number }
): AacIepGoal[] {
  const mluTarget = customTargets?.mluTarget || 3.0;
  const vocabTarget = customTargets?.vocabTarget || 50;

  // Goal 1: Expressive MLU Expansion
  const mluProgress = Math.min(100, Math.round((metrics.meanLengthOfUtterance / mluTarget) * 100));
  const mluStatus: 'mastered' | 'emerging' | 'developing' =
    metrics.meanLengthOfUtterance >= mluTarget
      ? 'mastered'
      : metrics.meanLengthOfUtterance >= mluTarget * 0.6
      ? 'emerging'
      : 'developing';

  // Goal 2: Core Vocabulary Acquisition
  const vocabProgress = Math.min(100, Math.round((metrics.distinctWordsCount / vocabTarget) * 100));
  const vocabStatus: 'mastered' | 'emerging' | 'developing' =
    metrics.distinctWordsCount >= vocabTarget
      ? 'mastered'
      : metrics.distinctWordsCount >= vocabTarget * 0.5
      ? 'emerging'
      : 'developing';

  // Goal 3: Multi-Intent Functional Range
  const intents = metrics.intentBreakdown;
  const activeFunctionsCount = [
    intents.requestsPercent,
    intents.questionsPercent,
    intents.socialPercent,
    intents.commentsPercent,
    intents.refusalsPercent,
  ].filter((pct) => pct >= 5).length;
  const functionsTarget = 4;
  const functionsProgress = Math.min(100, Math.round((activeFunctionsCount / functionsTarget) * 100));
  const functionsStatus: 'mastered' | 'emerging' | 'developing' =
    activeFunctionsCount >= functionsTarget
      ? 'mastered'
      : activeFunctionsCount >= 2
      ? 'emerging'
      : 'developing';

  // Goal 4: Autonomous Boundary & Refusal Advocacy
  const refusalTarget = 8;
  const refusalCurrent = intents.refusalsPercent;
  const refusalProgress = Math.min(100, Math.round((refusalCurrent / refusalTarget) * 100));
  const refusalStatus: 'mastered' | 'emerging' | 'developing' =
    refusalCurrent >= refusalTarget
      ? 'mastered'
      : refusalCurrent >= 3
      ? 'emerging'
      : 'developing';

  return [
    {
      id: 'goal-mlu',
      title: 'Expressive Phrase Length (MLU)',
      clinicalObjective: `Communicator will produce multi-word utterances with an average MLU of ${mluTarget.toFixed(1)}+ words across daily communicative opportunities.`,
      currentValue: metrics.meanLengthOfUtterance,
      targetValue: mluTarget,
      unit: 'words/phrase',
      status: mluStatus,
      progressPercent: mluProgress,
      category: 'mlu',
    },
    {
      id: 'goal-vocab',
      title: 'Active Core Vocabulary',
      clinicalObjective: `Communicator will independently select and combine at least ${vocabTarget} distinct symbolic words across home and school environments.`,
      currentValue: metrics.distinctWordsCount,
      targetValue: vocabTarget,
      unit: 'distinct words',
      status: vocabStatus,
      progressPercent: vocabProgress,
      category: 'vocabulary',
    },
    {
      id: 'goal-functions',
      title: 'Communicative Intent Diversity',
      clinicalObjective: `Communicator will express across at least ${functionsTarget} functional communicative intents (Requests, Questions, Social, Comments, Refusals).`,
      currentValue: activeFunctionsCount,
      targetValue: functionsTarget,
      unit: 'functions active',
      status: functionsStatus,
      progressPercent: functionsProgress,
      category: 'functions',
    },
    {
      id: 'goal-refusal',
      title: 'Self-Advocacy & Boundary Refusal',
      clinicalObjective: `Communicator will symbolically refuse or protest ("No", "Stop", "All done") to de-escalate sensory overload.`,
      currentValue: refusalCurrent,
      targetValue: refusalTarget,
      unit: '% self-advocacy',
      status: refusalStatus,
      progressPercent: refusalProgress,
      category: 'refusal',
    },
  ];
}

/**
 * Generates RFC 4180 compliant CSV content formatted for Speech-Language Pathologist therapy EHRs.
 */
export function generateAacClinicalCsv(
  childName: string,
  metrics: AacCommunicationMetrics,
  timeline: AacDailyDataPoint[],
  goals: AacIepGoal[]
): string {
  const rows: string[] = [];

  rows.push(`"BeeYou AAC Clinical Analytics & IEP Progress Export"`);
  rows.push(`"Communicator","${(childName || 'Child').replace(/"/g, '""')}"`);
  rows.push(`"Report Generated","${new Date().toISOString()}"`);
  rows.push(`"Total Utterances Spoken","${metrics.totalUtterancesSpoken}"`);
  rows.push(`"Mean Length of Utterance (MLU)","${metrics.meanLengthOfUtterance}"`);
  rows.push(`"Distinct Active Vocabulary","${metrics.distinctWordsCount}"`);
  rows.push(`"Vocabulary Diversity (TTR %)","${metrics.vocabularyDiversityPercent}%"`);
  rows.push(``);

  // IEP Goals Table
  rows.push(`"=== IEP GOAL BENCHMARKS ==="`);
  rows.push(`"Goal Name","Current Value","Target Value","Unit","Mastery Status","Progress %","Clinical Objective"`);
  for (const g of goals) {
    rows.push(
      `"${g.title.replace(/"/g, '""')}","${g.currentValue}","${g.targetValue}","${g.unit}","${g.status.toUpperCase()}","${g.progressPercent}%","${g.clinicalObjective.replace(/"/g, '""')}"`
    );
  }
  rows.push(``);

  // Communicative Intent Distribution
  rows.push(`"=== COMMUNICATIVE FUNCTIONS BREAKDOWN ==="`);
  rows.push(`"Function (Intent)","Percentage"`);
  rows.push(`"Requests & Wants (Mands)","${metrics.intentBreakdown.requestsPercent}%"`);
  rows.push(`"Questions & Inquiries","${metrics.intentBreakdown.questionsPercent}%"`);
  rows.push(`"Social & Greetings","${metrics.intentBreakdown.socialPercent}%"`);
  rows.push(`"Comments & Declaratives","${metrics.intentBreakdown.commentsPercent}%"`);
  rows.push(`"Boundary Refusals & Protests","${metrics.intentBreakdown.refusalsPercent}%"`);
  rows.push(``);

  // Daily Timeline Table
  rows.push(`"=== DAILY TIMELINE DATA ==="`);
  rows.push(`"Date","Day","Utterances Spoken","Words Recorded","MLU (Words/Phrase)","Distinct Words"`);
  for (const d of timeline) {
    rows.push(
      `"${d.date}","${d.shortDay}","${d.utterances}","${d.words}","${d.mlu}","${d.distinctWords}"`
    );
  }
  rows.push(``);

  // Top Phrases Table
  rows.push(`"=== TOP FREQUENT PHRASES ==="`);
  rows.push(`"Rank","Phrase","Times Spoken","Last Used At"`);
  metrics.topPhrases.forEach((p, idx) => {
    rows.push(`"${idx + 1}","${p.text.replace(/"/g, '""')}","${p.count}","${p.lastUsedAt || ''}"`);
  });

  return '\uFEFF' + rows.join('\r\n');
}

/**
 * Downloads clinical CSV data to device storage.
 */
export function downloadAacClinicalCsv(filename: string, csvContent: string): void {
  try {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Failed to download CSV:', err);
  }
}
