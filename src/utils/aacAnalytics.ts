import { FavoriteSentence } from '../types';
import { getSmartFlowFrequencyStats } from './smartFlowFrequency';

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
