import { getVoicePersonaById } from '../../data/voicePersonasData';
import { t } from '../../services/translator';
import { synthesizeWithPiper, isPiperVoiceReadySync } from '../../services/piperTtsService';
import { formatForNaturalSpeech } from './speechFormatter';
import {
  getLocalCacheOnly,
  getOrFetchAudioItem,
  getTtsCacheKey,
  getTtsStreamUrl,
  audioMemoryCache,
  TTS_CACHE_NAME,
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

  // System native voice runs directly on-device hardware with 0ms latency
  if (selectedPersonaId === 'system') return;

  const voiceToUse = selectedPersonaId;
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
            timeoutMs: 2000,
          });
          if (buf && isAudioPayload(buf)) {
            const blob = new Blob([buf], { type: 'audio/wav' });
            const blobUrl = URL.createObjectURL(blob);
            audioMemoryCache.set(cacheKey, { blobUrl, buffer: buf });
            if (typeof window !== 'undefined' && 'caches' in window) {
              const fullUrl = new URL(streamUrl, window.location.origin).href;
              const resToCache = new Response(buf.slice(0), {
                headers: {
                  'content-type': 'audio/wav',
                  'cache-control': 'public, max-age=31536000, immutable',
                },
              });
              caches.open(TTS_CACHE_NAME).then((c) => c.put(fullUrl, resToCache)).catch(() => {});
            }
          }
        } catch {}
        await new Promise((r) => setTimeout(r, 60));
      }
    }
  });
}

/**
 * Predictive Screen Pre-loader:
 * Pre-warms words visible on the active view in the background.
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

  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  const idleFn = (window as any).requestIdleCallback || ((cb: any) => setTimeout(cb, 100));
  idleFn(async () => {
    for (const phrase of phrases) {
      const formatted = formatForNaturalSpeech(phrase);
      if (!formatted) continue;

      const cacheKey = getTtsCacheKey(voiceToUse, normalizedLang, formatted);
      const streamUrl = getTtsStreamUrl(voiceToUse, normalizedLang, formatted);

      const existing = await getLocalCacheOnly(streamUrl, cacheKey);
      if (existing) continue;

      try {
        await getOrFetchAudioItem(streamUrl, cacheKey);
      } catch {}

      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  });
}
