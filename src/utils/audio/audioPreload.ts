import { getVoicePersonaById, getDefaultVoicePersonaForLanguage } from '../../data/voicePersonasData';
import { t } from '../../services/translator';
import { synthesizeWithPiper, isPiperVoiceReadySync, resolvePiperVoiceId } from '../../services/piperTtsService';
import { formatForNaturalSpeech } from './speechFormatter';
import {
  getLocalCacheOnly,
  getOrFetchAudioItem,
  getTtsCacheKey,
  getTtsStreamUrl,
  audioMemoryCache,
  TTS_CACHE_NAME,
  cachePiperAudio,
} from './audioCache';
import { isAudioPayload } from './audioWavEngine';

export const CORE_AAC_VOCABULARY = [
  'Yes',
  'No',
  'Help',
  'Water',
  'More',
  'Stop',
  'Please',
  'Thank You',
  'All Done',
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
  'Wait',
  'Happy',
  'Calm',
  'Sad',
  'Angry',
  'Tired',
  'Apple',
  'Pizza',
  'Bathroom',
  'Break',
  'Home',
  'Food',
  'This',
  'A',
  'To',
  // 9 Tactile AAC Sensory Board Communicative Phrases
  'I want food',
  'I want a drink',
  'I want to play',
  'Go somewhere',
  'How I feel',
  'I need a break',
  'I want this',
  'I need help',
  'Please stop',
  // Sensory Needs
  'Too loud',
  'It is too loud',
  'Too bright',
  'It is too bright',
];

export const BUNDLED_CORE_SLUGS = new Set<string>(
  CORE_AAC_VOCABULARY.map((phrase) => phrase.toLowerCase().replace(/[^a-z0-9]/g, ''))
);

const prewarmThrottleMap = new Map<string, number>();

/**
 * Pre-warms core AAC vocabulary into persistent browser CacheStorage & memory cache.
 * Automatically runs for the active persona across any language.
 * Runs on idle priority so it never impacts UI responsiveness or app boot time.
 */
export async function prewarmCoreAudioVocabulary(persona: string = 'system', lang: string = 'en'): Promise<void> {
  if (typeof window === 'undefined') return;
  const personaObj = getVoicePersonaById(persona);
  const selectedPersonaId = personaObj.id;

  const normalizedLang =
    (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' :
    (lang === 'zh' || lang.startsWith('zh')) ? 'zh' :
    lang.substring(0, 2);

  const voiceToUse = selectedPersonaId === 'system' ? getDefaultVoicePersonaForLanguage(normalizedLang) : selectedPersonaId;
  const throttleKey = `${voiceToUse}_${normalizedLang}`;
  const now = Date.now();
  if (prewarmThrottleMap.has(throttleKey) && now - prewarmThrottleMap.get(throttleKey)! < 60000) {
    return;
  }
  prewarmThrottleMap.set(throttleKey, now);

  const idleFn = (window as any).requestIdleCallback || ((cb: any) => setTimeout(cb, 100));
  idleFn(async () => {
    // Populate RAM and local cache using the consistent selected Piper neural voice during idle time
    if (isPiperVoiceReadySync(voiceToUse, normalizedLang)) {
      for (const phrase of CORE_AAC_VOCABULARY) {
        const translated = normalizedLang !== 'en' ? t(phrase) : phrase;
        const formatted = formatForNaturalSpeech(translated);
        if (!formatted) continue;
        const cacheKey = getTtsCacheKey(voiceToUse, normalizedLang, formatted);
        const streamUrl = getTtsStreamUrl(voiceToUse, normalizedLang, formatted);
        const existing = await getLocalCacheOnly(streamUrl, cacheKey);
        if (existing) continue;

        try {
          const buf = await synthesizeWithPiper(formatted, voiceToUse, normalizedLang, {
            timeoutMs: 4000,
          });
          if (buf && isAudioPayload(buf)) {
            cachePiperAudio(voiceToUse, normalizedLang, formatted, buf);
          }
        } catch {}
        await new Promise((r) => setTimeout(r, 60));
      }
    }
  });
}

let currentPrewarmAbort: AbortController | null = null;

/**
 * Aborts any active background pre-warming loop so interactive user speech has 100% thread priority.
 */
export function cancelBackgroundPrewarming(): void {
  if (currentPrewarmAbort) {
    try {
      currentPrewarmAbort.abort();
    } catch {}
    currentPrewarmAbort = null;
  }
}

/**
 * Predictive Custom Word & Added Phrase Pre-loader:
 * Pre-warms explicitly added symbols or phrases in the background using on-device Piper TTS.
 * Immediately yields if user starts speaking.
 */
export function prewarmPhrases(phrases: string[], persona: string = 'system', lang: string = 'en'): void {
  if (typeof window === 'undefined' || !phrases || phrases.length === 0) return;
  const personaObj = getVoicePersonaById(persona);
  const selectedPersonaId = personaObj.id;
  if (selectedPersonaId === 'system') return;
  const voiceToUse = selectedPersonaId;

  const normalizedLang =
    (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' :
    (lang === 'zh' || lang.startsWith('zh')) ? 'zh' :
    lang.substring(0, 2);

  // If this persona/language does not use Piper (e.g. Japanese, Korean, system), skip
  const piperVoiceId = resolvePiperVoiceId(voiceToUse, normalizedLang);
  if (!piperVoiceId) return;

  // Cancel any prior background pre-warming so tasks don't queue up
  cancelBackgroundPrewarming();
  const abortCtrl = new AbortController();
  currentPrewarmAbort = abortCtrl;

  const idleFn = (window as any).requestIdleCallback || ((cb: any) => setTimeout(cb, 60));
  idleFn(async () => {
    for (const phrase of phrases) {
      if (abortCtrl.signal.aborted) break;

      const formatted = formatForNaturalSpeech(phrase);
      if (!formatted) continue;

      const cacheKey = getTtsCacheKey(voiceToUse, normalizedLang, formatted);
      const streamUrl = getTtsStreamUrl(voiceToUse, normalizedLang, formatted);

      const existing = await getLocalCacheOnly(streamUrl, cacheKey);
      if (existing || abortCtrl.signal.aborted) continue;

      try {
        const buf = await synthesizeWithPiper(formatted, voiceToUse, normalizedLang, {
          timeoutMs: 6000,
          signal: abortCtrl.signal,
          isCancelled: () => abortCtrl.signal.aborted,
        });
        if (buf && isAudioPayload(buf) && !abortCtrl.signal.aborted) {
          cachePiperAudio(voiceToUse, normalizedLang, formatted, buf);
        }
      } catch {}

      if (abortCtrl.signal.aborted) break;
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    if (currentPrewarmAbort === abortCtrl) {
      currentPrewarmAbort = null;
    }
  });
}
