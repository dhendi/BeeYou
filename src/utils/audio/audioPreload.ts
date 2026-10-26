import { getVoicePersonaById, getDefaultVoicePersonaForLanguage } from '../../data/voicePersonasData';
import { t } from '../../services/translator';
import { synthesizeWithPiper, preloadPiperVoice, resolvePiperVoiceId } from '../../services/piperTtsService';
import { formatForNaturalSpeech } from './speechFormatter';
import {
  getLocalCacheOnly,
  getMemoryCacheSync,
  getTtsCacheKey,
  getTtsStreamUrl,
  cachePiperAudio,
} from './audioCache';
import { isAudioPayload } from './audioWavEngine';

export const CORE_AAC_VOCABULARY = [
  // 24 Core Board Tiles (in exact motorIndex order so visible Core Board tiles are always hydrated first)
  'I',
  'You',
  'We',
  'My',
  'Want',
  'Need',
  'Like',
  'Go',
  'See',
  'Feel',
  'Eat',
  'Drink',
  'Play',
  'Help',
  'Help me',
  'Stop',
  'Wait',
  'Wait please',
  'More',
  'All Done',
  "Don't",
  'Yes',
  'No',
  'Break',
  'I need a break',
  'Please',
  'What Next?',
  "What's next?",
  // 9 Tactile AAC Sensory Board Communicative Phrases
  'I want food',
  'I want a drink',
  'I want to play',
  'Go somewhere',
  'How I feel',
  'I want this',
  'I need help',
  'Please stop',
  // High-frequency Favorites & Category Starters
  'Water',
  'Thank You',
  'Happy',
  'I am happy',
  'Calm',
  'I feel calm',
  'Sad',
  'I feel sad',
  'Angry',
  'I feel angry',
  'Tired',
  'I am tired',
  'Apple',
  'Pizza',
  'Bathroom',
  'Toilet',
  'I need to use the toilet',
  'Home',
  'Mom',
  'Dad',
  'Tablet',
  'Hurt',
  'Something hurts',
  'Headphones',
  'I need my headphones',
  'Food',
  'This',
  'A',
  'To',
  // Sensory Needs
  'Too loud',
  'It is too loud',
  'Too bright',
  'It is too bright',
];

export const BUNDLED_CORE_SLUGS = new Set<string>(
  CORE_AAC_VOCABULARY.map((phrase) => phrase.toLowerCase().replace(/[^a-z0-9]/g, ''))
);

let currentPrewarmAbort: AbortController | null = null;
let currentPrewarmActivePhrase: string | null = null;
let activePrewarmVoiceKey = '';
let pendingPrewarmQueue: string[] = [];
let isWorkerLoopRunning = false;
let resumeTimer: ReturnType<typeof setTimeout> | null = null;

export function getActivePrewarmingPhrase(): string | null {
  return currentPrewarmActivePhrase;
}

function normalizeLangCode(lang: string = 'en'): string {
  const l = (lang || 'en').toLowerCase();
  if (l === 'fr_ca' || l === 'fr-ca') return 'fr_ca';
  if (l === 'zh' || l.startsWith('zh')) return 'zh';
  return l.substring(0, 2);
}

/**
 * Phase 1: Fast parallel hydration from L2 CacheStorage into L1 RAM (audioMemoryCache)
 * and WebAudio AudioBuffer cache (decodedAudioBufferCache).
 * Completes in ~5-15ms for all already-cached phrases without waiting on Piper ONNX synthesis.
 */
async function hydrateCachedPhrasesToRam(
  phrases: string[],
  voiceToUse: string,
  normalizedLang: string
): Promise<string[]> {
  const uncachedFormatted: string[] = [];
  const seen = new Set<string>();

  await Promise.all(
    phrases.map(async (rawPhrase) => {
      const formatted = formatForNaturalSpeech(rawPhrase);
      if (!formatted) return;
      const cacheKey = getTtsCacheKey(voiceToUse, normalizedLang, formatted);
      if (seen.has(cacheKey)) return;
      seen.add(cacheKey);

      if (getMemoryCacheSync(cacheKey)) {
        return;
      }

      const streamUrl = getTtsStreamUrl(voiceToUse, normalizedLang, formatted);
      const existing = await getLocalCacheOnly(streamUrl, cacheKey);
      if (!existing) {
        uncachedFormatted.push(formatted);
      }
    })
  );

  return uncachedFormatted;
}

/**
 * Phase 2: Drains pendingPrewarmQueue using on-device Piper neural TTS during idle cycles.
 * Yields immediately when the user speaks, and automatically resumes remaining items afterward.
 */
function scheduleQueueDrain(voiceToUse: string, normalizedLang: string, delayMs = 40): void {
  if (typeof window === 'undefined') return;
  if (isWorkerLoopRunning) return;
  if (resumeTimer) {
    clearTimeout(resumeTimer);
    resumeTimer = null;
  }

  resumeTimer = setTimeout(() => {
    resumeTimer = null;
    if (isWorkerLoopRunning || pendingPrewarmQueue.length === 0) return;

    const abortCtrl = new AbortController();
    currentPrewarmAbort = abortCtrl;
    isWorkerLoopRunning = true;

    void (async () => {
      try {
        // Ensure Piper ONNX voice model is initialized (never silently bail out if still loading at boot)
        await preloadPiperVoice(voiceToUse, normalizedLang).catch(() => {});

        while (pendingPrewarmQueue.length > 0 && !abortCtrl.signal.aborted) {
          const formatted = pendingPrewarmQueue[0];
          const cacheKey = getTtsCacheKey(voiceToUse, normalizedLang, formatted);
          const streamUrl = getTtsStreamUrl(voiceToUse, normalizedLang, formatted);

          const existing = getMemoryCacheSync(cacheKey) || (await getLocalCacheOnly(streamUrl, cacheKey));
          if (existing) {
            pendingPrewarmQueue.shift();
            continue;
          }

          if (abortCtrl.signal.aborted) break;
          currentPrewarmActivePhrase = formatted;

          try {
            const buf = await synthesizeWithPiper(formatted, voiceToUse, normalizedLang, {
              timeoutMs: 15000,
              signal: abortCtrl.signal,
              isCancelled: () => abortCtrl.signal.aborted,
            });
            if (buf && isAudioPayload(buf) && !abortCtrl.signal.aborted) {
              cachePiperAudio(voiceToUse, normalizedLang, formatted, buf);
              pendingPrewarmQueue.shift();
            } else if (!abortCtrl.signal.aborted) {
              // Remove failed item so queue doesn't stall
              pendingPrewarmQueue.shift();
            }
          } catch {
            if (!abortCtrl.signal.aborted) {
              pendingPrewarmQueue.shift();
            }
          } finally {
            if (currentPrewarmActivePhrase === formatted) {
              currentPrewarmActivePhrase = null;
            }
          }

          if (abortCtrl.signal.aborted) break;
          await new Promise((r) => setTimeout(r, 25));
        }
      } finally {
        isWorkerLoopRunning = false;
        if (currentPrewarmAbort === abortCtrl) {
          currentPrewarmAbort = null;
        }
      }
    })();
  }, delayMs);
}

/**
 * Aborts active background pre-warming synthesis step so interactive user speech has 100% thread priority,
 * then automatically resumes pre-warming the remaining vocabulary after the user's utterance starts.
 */
export function cancelBackgroundPrewarming(phraseToPreserve?: string): void {
  // If the currently in-flight phrase matches what the user is speaking, do not cancel it!
  // Let it finish and coalesce via synthesizeWithPiper's inFlightPiperPredictions map.
  if (
    phraseToPreserve &&
    currentPrewarmActivePhrase &&
    currentPrewarmActivePhrase.toLowerCase().trim() === phraseToPreserve.toLowerCase().trim()
  ) {
    return;
  }

  if (currentPrewarmAbort) {
    try {
      currentPrewarmAbort.abort();
    } catch {}
    currentPrewarmAbort = null;
    currentPrewarmActivePhrase = null;
  }

  // Automatically resume draining the remaining pre-warm queue after interactive speech starts
  if (pendingPrewarmQueue.length > 0 && activePrewarmVoiceKey) {
    const [voiceToUse, normalizedLang] = activePrewarmVoiceKey.split('::');
    if (voiceToUse && normalizedLang) {
      scheduleQueueDrain(voiceToUse, normalizedLang, 650);
    }
  }
}

/**
 * Pre-warms core AAC vocabulary into persistent browser CacheStorage, L1 RAM, and decoded AudioBuffer cache.
 * Automatically runs for the active persona across any language.
 */
export async function prewarmCoreAudioVocabulary(persona: string = 'system', lang: string = 'en'): Promise<void> {
  if (typeof window === 'undefined') return;
  const personaObj = getVoicePersonaById(persona);
  const voiceToUse = (personaObj.id === 'system' || !personaObj.id)
    ? (getDefaultVoicePersonaForLanguage(lang) || 'amy')
    : personaObj.id;

  const normalizedLang = normalizeLangCode(lang);
  if (!resolvePiperVoiceId(voiceToUse, normalizedLang)) return;

  const voiceKey = `${voiceToUse}::${normalizedLang}`;
  if (activePrewarmVoiceKey !== voiceKey) {
    activePrewarmVoiceKey = voiceKey;
    pendingPrewarmQueue = [];
  }

  const localizedCore = CORE_AAC_VOCABULARY.map((phrase) =>
    normalizedLang !== 'en' ? t(phrase) : phrase
  );

  // Phase 1: Immediately promote any existing CacheStorage entries into L1 RAM & decoded AudioBuffer (<15ms)
  const uncached = await hydrateCachedPhrasesToRam(localizedCore, voiceToUse, normalizedLang);

  // Phase 2: Enqueue any uncached core words and drain in background
  if (uncached.length > 0) {
    const existingSet = new Set(pendingPrewarmQueue);
    for (const item of uncached) {
      if (!existingSet.has(item)) {
        pendingPrewarmQueue.push(item);
        existingSet.add(item);
      }
    }
    scheduleQueueDrain(voiceToUse, normalizedLang, 40);
  }
}

/**
 * Predictive Custom Word & Visible Board Pre-loader:
 * Immediately hydrates cached phrases into RAM/AudioBuffer and prioritizes uncached phrases
 * at the front of the background Piper synthesis queue without discarding core vocabulary tasks.
 */
export function prewarmPhrases(phrases: string[], persona: string = 'system', lang: string = 'en'): void {
  if (typeof window === 'undefined' || !phrases || phrases.length === 0) return;
  const personaObj = getVoicePersonaById(persona);
  const voiceToUse = (personaObj.id === 'system' || !personaObj.id)
    ? (getDefaultVoicePersonaForLanguage(lang) || 'amy')
    : personaObj.id;

  const normalizedLang = normalizeLangCode(lang);
  if (!resolvePiperVoiceId(voiceToUse, normalizedLang)) return;

  const voiceKey = `${voiceToUse}::${normalizedLang}`;
  if (activePrewarmVoiceKey !== voiceKey) {
    activePrewarmVoiceKey = voiceKey;
    pendingPrewarmQueue = [];
  }

  void (async () => {
    // Phase 1: Immediately promote any existing CacheStorage entries into L1 RAM & decoded AudioBuffer
    const uncachedPriority = await hydrateCachedPhrasesToRam(phrases, voiceToUse, normalizedLang);

    // Phase 2: Prepend priority phrases (e.g. newly added word "orange" or currently visible board tiles)
    // to the front of the synthesis queue while preserving remaining core vocabulary items behind them
    if (uncachedPriority.length > 0) {
      const prioritySet = new Set(uncachedPriority);
      const remainingQueue = pendingPrewarmQueue.filter((p) => !prioritySet.has(p));
      pendingPrewarmQueue = [...uncachedPriority, ...remainingQueue];
      scheduleQueueDrain(voiceToUse, normalizedLang, 10);
    }
  })();
}
