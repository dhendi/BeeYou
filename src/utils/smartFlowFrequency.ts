import { AACItem } from '../types';

/**
 * SmartFlow Adaptive Personal Frequency Engine (Phase 5)
 * 
 * Learns the communicator's unique, personal communication patterns completely on-device.
 * Boosts the child's real favorite words and phrases (e.g. "mac and cheese", "blue blanket", "park")
 * to the top of the SmartFlow predictive ribbon and board spotlight.
 * 
 * 100% private, on-device, zero telemetry.
 */

export const SMARTFLOW_FREQ_STORAGE_KEY = 'beeyou_smartflow_frequency_data';

export interface SmartFlowFrequencyData {
  unigrams: Record<string, number>;
  bigrams: Record<string, Record<string, number>>;
  trigrams: Record<string, Record<string, number>>;
  lastUpdated: string;
}

const DEFAULT_FREQ_DATA: SmartFlowFrequencyData = {
  unigrams: {},
  bigrams: {},
  trigrams: {},
  lastUpdated: new Date().toISOString(),
};

// In-memory cache for ultra-fast, synchronous lookups during 60fps tile rendering
let cachedData: SmartFlowFrequencyData | null = null;

function loadFrequencyData(): SmartFlowFrequencyData {
  if (cachedData) return cachedData;
  try {
    const raw = localStorage.getItem(SMARTFLOW_FREQ_STORAGE_KEY);
    if (raw) {
      cachedData = JSON.parse(raw);
      return cachedData!;
    }
  } catch {}
  cachedData = { ...DEFAULT_FREQ_DATA };
  return cachedData;
}

function saveFrequencyData(data: SmartFlowFrequencyData): void {
  cachedData = data;
  try {
    localStorage.setItem(SMARTFLOW_FREQ_STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('beeyou_smartflow_freq_updated'));
  } catch {}
}

/**
 * Records a spoken AAC sentence to learn personal n-gram transitions.
 */
export function recordSpokenSentenceFrequency(sentence: (AACItem | string)[]): void {
  if (!sentence || sentence.length === 0) return;

  const data = loadFrequencyData();
  const tokens = sentence
    .map((item) => (typeof item === 'string' ? item : item.label || '').trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) return;

  // 1. Record Unigrams (single word frequency)
  for (const token of tokens) {
    data.unigrams[token] = (data.unigrams[token] || 0) + 1;
  }

  // 2. Record Bigrams (pair transitions, e.g. "want" -> "blanket")
  for (let i = 0; i < tokens.length - 1; i++) {
    const prev = tokens[i];
    const next = tokens[i + 1];
    if (!data.bigrams[prev]) data.bigrams[prev] = {};
    data.bigrams[prev][next] = (data.bigrams[prev][next] || 0) + 1;
  }

  // 3. Record Trigrams (triplet transitions, e.g. "i want" -> "mac and cheese")
  for (let i = 0; i < tokens.length - 2; i++) {
    const key = `${tokens[i]} ${tokens[i + 1]}`;
    const next = tokens[i + 2];
    if (!data.trigrams[key]) data.trigrams[key] = {};
    data.trigrams[key][next] = (data.trigrams[key][next] || 0) + 1;
  }

  data.lastUpdated = new Date().toISOString();
  saveFrequencyData(data);
}

/**
 * Returns personal candidate words that historically followed the given tokens,
 * ordered by frequency.
 */
export function getPersonalFollowUpCandidates(tokens: string[], limit: number = 5): string[] {
  if (!tokens || tokens.length === 0) return [];

  const data = loadFrequencyData();
  const cleanTokens = tokens.map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (cleanTokens.length === 0) return [];

  const scores: Record<string, number> = {};

  // Check trigram match (last 2 tokens)
  if (cleanTokens.length >= 2) {
    const triKey = `${cleanTokens[cleanTokens.length - 2]} ${cleanTokens[cleanTokens.length - 1]}`;
    const triFollowers = data.trigrams[triKey];
    if (triFollowers) {
      for (const [word, count] of Object.entries(triFollowers)) {
        scores[word] = (scores[word] || 0) + count * 5; // Heavy weight for 3-gram match
      }
    }
  }

  // Check bigram match (last token)
  const lastToken = cleanTokens[cleanTokens.length - 1];
  const biFollowers = data.bigrams[lastToken];
  if (biFollowers) {
    for (const [word, count] of Object.entries(biFollowers)) {
      scores[word] = (scores[word] || 0) + count * 2; // Moderate weight for bigram match
    }
  }

  return Object.keys(scores)
    .sort((a, b) => scores[b] - scores[a])
    .slice(0, limit);
}

/**
 * Re-ranks base candidates by blending grammar defaults with the child's personal usage history.
 */
export function rankCandidatesWithPersonalHistory(
  baseCandidates: string[],
  sentenceTokens: string[],
  availableItems: AACItem[],
  limit: number = 8
): string[] {
  const data = loadFrequencyData();
  const cleanTokens = sentenceTokens.map((t) => t.trim().toLowerCase()).filter(Boolean);

  // 1. Get personal follow-up words that the child has actually said after this context
  const personalWords = getPersonalFollowUpCandidates(cleanTokens, 4);

  // 2. Score candidates
  const scored = new Map<string, number>();

  // Add personal words first with high base priority
  for (let i = 0; i < personalWords.length; i++) {
    const w = personalWords[i];
    scored.set(w, 1000 - i * 50);
  }

  // Add standard base candidates with clinical motor ordering
  for (let i = 0; i < baseCandidates.length; i++) {
    const c = baseCandidates[i].toLowerCase().trim();
    const existing = scored.get(c) || 0;
    // Base score descending from 500 down
    const baseScore = 500 - i * 20;
    // Add extra weight if communicator generally uses this word frequently
    const unigramBoost = Math.min((data.unigrams[c] || 0) * 5, 200);
    scored.set(c, Math.max(existing, baseScore + unigramBoost));
  }

  // Sort candidates by combined score
  const sorted = Array.from(scored.keys()).sort((a, b) => (scored.get(b) || 0) - (scored.get(a) || 0));

  return sorted.slice(0, limit);
}

/**
 * Resets all learned frequency data on demand.
 */
export function clearSmartFlowFrequencyData(): void {
  cachedData = { ...DEFAULT_FREQ_DATA, lastUpdated: new Date().toISOString() };
  try {
    localStorage.removeItem(SMARTFLOW_FREQ_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('beeyou_smartflow_freq_updated'));
  } catch {}
}

/**
 * Returns aggregate frequency stats for caregiver visibility.
 */
export function getSmartFlowFrequencyStats(): {
  totalWordsRecorded: number;
  distinctWordsCount: number;
  topWords: Array<{ word: string; count: number }>;
} {
  const data = loadFrequencyData();
  const distinct = Object.keys(data.unigrams);
  const total = distinct.reduce((acc, k) => acc + (data.unigrams[k] || 0), 0);
  const top = distinct
    .map((k) => ({ word: k, count: data.unigrams[k] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    totalWordsRecorded: total,
    distinctWordsCount: distinct.length,
    topWords: top,
  };
}
