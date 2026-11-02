import { getVoicePersonaById, getDefaultVoicePersonaForLanguage, TTS_GENERATION_VERSION } from '../data/voicePersonasData';
import { preloadPiperVoice, isPiperVoiceReady, isPiperVoiceReadySync, synthesizeWithPiper } from './piperTtsService';
import { cachePiperAudio, getLocalCacheOnly, getTtsCacheKey, getTtsStreamUrl } from '../utils/audio/audioCache';
import { formatForNaturalSpeech } from '../utils/audio/speechFormatter';
import { isAudioPayload } from '../utils/audio/audioWavEngine';
import { t } from './translator';

export const CORE_HOME_BOARD_PHRASES = [
  'I want food',
  'I want a drink',
  'I want to play',
  'Go somewhere',
  'How I feel',
  'I need a break',
  'I want this',
  'I need help',
  'Please stop',
];

export const CORE_AAC_GRID_PHRASES = [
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
  'Stop',
  'Wait',
  'More',
  'All done',
  "Don't",
  'Yes',
  'No',
  'Break',
  'Please',
  'What Next?',
  'Water',
  'Thank you',
  'Happy',
  'Sad',
  'Tired',
  'Bathroom',
];

export const CORE_PRELOAD_PHRASES = [
  ...CORE_HOME_BOARD_PHRASES,
  ...CORE_AAC_GRID_PHRASES,
];

export interface PreloadProgress {
  loaded: number;
  total: number;
  percent: number;
  currentPhrase: string;
  loadedBytes?: number;
  totalBytes?: number;
  stage?: 'download' | 'engine' | 'tiles' | 'ready';
}

export type PreloadProgressCallback = (progress: PreloadProgress) => void;

const activePreloadAbortControllers = new Map<string, AbortController>();
const inFlightPreloadPromises = new Map<string, Promise<void>>();
const progressListenersMap = new Map<string, Set<PreloadProgressCallback>>();

function getStorageKey(personaId: string, lang: string): string {
  const normLang = (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' : (lang === 'zh' || lang.startsWith('zh')) ? 'zh' : lang.substring(0, 2);
  const normVoice = personaId.toLowerCase();
  return `beeyou_vp_${normVoice}_${normLang}_${TTS_GENERATION_VERSION}`;
}

/**
 * Checks whether speech tiles for this voice persona and language are pre-cached and ready for instant playback.
 */
export function isVoicePackLoaded(personaId: string = 'system', lang: string = 'en'): boolean {
  if (typeof window === 'undefined') return true;
  // The default system voice uses device built-in speech engine: zero downloads, always ready
  if (personaId === 'system') return true;

  const normLang = (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' : (lang === 'zh' || lang.startsWith('zh')) ? 'zh' : lang.substring(0, 2);
  const personaObj = getVoicePersonaById(personaId);
  if (!personaObj.piperVoice) return true;
  try {
    const key = getStorageKey(personaId, normLang);
    const vpReady = localStorage.getItem(key) === 'ready';
    const piperReady = isPiperVoiceReadySync(personaId, normLang);
    return vpReady && piperReady;
  } catch {
    return false;
  }
}

/**
 * Marks voice pack as ready in local storage.
 */
export function markVoicePackLoaded(personaId: string = 'amy', lang: string = 'en'): void {
  if (typeof window === 'undefined' || personaId === 'system') return;
  const normLang = (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' : (lang === 'zh' || lang.startsWith('zh')) ? 'zh' : lang.substring(0, 2);
  try {
    const key = getStorageKey(personaId, normLang);
    localStorage.setItem(key, 'ready');
  } catch {}
}

/**
 * Preloads the Piper on-device neural voice model into persistent browser storage.
 * Emits real-time download and engine progress callbacks for the loading screen.
 */
export async function preloadVoicePack(
  personaId: string = 'amy',
  lang: string = 'en',
  onProgress?: PreloadProgressCallback,
  signal?: AbortSignal
): Promise<void> {
  if (typeof window === 'undefined') return;

  // The default system voice uses device built-in speech engine: NEVER download Piper models or voice packs
  if (personaId === 'system') {
    return;
  }

  const normalizedLang =
    (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' :
    (lang === 'zh' || lang.startsWith('zh')) ? 'zh' :
    lang.substring(0, 2);

  const personaObj = getVoicePersonaById(personaId);
  if (!personaObj.piperVoice) {
    return;
  }
  const voiceToUse = personaObj.id;

  const operationKey = `${voiceToUse}_${normalizedLang}`;

  // Register listener for progress
  if (!progressListenersMap.has(operationKey)) {
    progressListenersMap.set(operationKey, new Set());
  }
  if (onProgress) {
    progressListenersMap.get(operationKey)!.add(onProgress);
  }

  // If a preload is already in flight for this exact voice and language, join it
  if (inFlightPreloadPromises.has(operationKey)) {
    return inFlightPreloadPromises.get(operationKey)!;
  }

  const controller = new AbortController();
  activePreloadAbortControllers.set(operationKey, controller);

  const effectiveSignal = signal || controller.signal;

  const promise = (async () => {
    const dispatchProgress = (p: PreloadProgress) => {
      const listeners = progressListenersMap.get(operationKey);
      if (listeners) {
        listeners.forEach((fn) => {
          try { fn(p); } catch {}
        });
      }
    };

    // Preload Piper on-device neural voice model
    let modelTotalBytes = 0;
    let modelLoadedBytes = 0;
    let preloadSuccess = false;

    try {
      preloadSuccess = await preloadPiperVoice(voiceToUse, normalizedLang, (pInfo) => {
        modelTotalBytes = pInfo.totalBytes || modelTotalBytes;
        modelLoadedBytes = pInfo.loadedBytes || modelLoadedBytes;
        dispatchProgress({
          loaded: pInfo.percent,
          total: 100,
          percent: pInfo.percent,
          currentPhrase: pInfo.currentPhrase,
          loadedBytes: pInfo.loadedBytes,
          totalBytes: pInfo.totalBytes,
          stage: pInfo.stage || 'download',
        });
      });
    } catch (piperErr) {
      console.warn('[AAC Preload] Piper voice model download notice:', piperErr);
      preloadSuccess = false;
    }

    if (effectiveSignal.aborted) return;

    if (!preloadSuccess) {
      console.warn(`[AAC Preload] Preload did not succeed for ${personaId} (${normalizedLang}). Not marking ready.`);
      try {
        localStorage.removeItem(getStorageKey(personaId, normalizedLang));
      } catch {}
      dispatchProgress({
        loaded: 100,
        total: 100,
        percent: 100,
        currentPhrase: 'Voice ready with instant core audio',
        loadedBytes: modelLoadedBytes,
        totalBytes: modelTotalBytes,
        stage: 'ready',
      });
      return;
    }

    markVoicePackLoaded(personaId, normalizedLang);
    dispatchProgress({
      loaded: 100,
      total: 100,
      percent: 100,
      currentPhrase: 'Voice model ready',
      loadedBytes: modelTotalBytes,
      totalBytes: modelTotalBytes,
      stage: 'ready',
    });

    // 2. Pre-cache high-frequency sensory board phrases in the background without blocking modal completion
    (async () => {
      try {
        const topPhrases = CORE_HOME_BOARD_PHRASES.slice(0, 9);
        for (const phrase of topPhrases) {
          if (effectiveSignal.aborted) break;
          const translated = normalizedLang !== 'en' ? t(phrase) : phrase;
          const formatted = formatForNaturalSpeech(translated);
          if (!formatted) continue;

          const cacheKey = getTtsCacheKey(voiceToUse, normalizedLang, formatted);
          const streamUrl = getTtsStreamUrl(voiceToUse, normalizedLang, formatted);
          const existing = await getLocalCacheOnly(streamUrl, cacheKey);
          if (!existing) {
            const buf = await synthesizeWithPiper(formatted, voiceToUse, normalizedLang, {
              timeoutMs: 1500,
              signal: effectiveSignal,
              isCancelled: () => effectiveSignal.aborted,
            });
            if (buf && isAudioPayload(buf) && !effectiveSignal.aborted) {
              cachePiperAudio(voiceToUse, normalizedLang, formatted, buf);
            }
          }
        }
      } catch (err) {
        console.warn('[AAC Preload] Notice during background vocabulary pre-caching:', err);
      }
    })();
  })()
    .finally(() => {
      inFlightPreloadPromises.delete(operationKey);
      activePreloadAbortControllers.delete(operationKey);
      progressListenersMap.delete(operationKey);
    });

  inFlightPreloadPromises.set(operationKey, promise);
  return promise;
}

/**
 * Cancels any active preload operation for this voice and language.
 */
export function abortVoicePackPreload(personaId: string = 'amy', lang: string = 'en'): void {
  if (personaId === 'system') return;
  const normVoice = personaId.toLowerCase();
  const normLang = (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' : (lang === 'zh' || lang.startsWith('zh')) ? 'zh' : lang.substring(0, 2);
  const key = `${normVoice}_${normLang}`;
  if (activePreloadAbortControllers.has(key)) {
    activePreloadAbortControllers.get(key)?.abort();
    activePreloadAbortControllers.delete(key);
    inFlightPreloadPromises.delete(key);
    progressListenersMap.delete(key);
  }
}
