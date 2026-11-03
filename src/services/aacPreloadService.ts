import { getVoicePersonaById, TTS_GENERATION_VERSION } from '../data/voicePersonasData';
import { preloadPiperVoice, isPiperVoiceReadySync } from './piperTtsService';

export interface PreloadProgress {
  loaded: number;
  total: number;
  percent: number;
  currentPhrase: string;
  loadedBytes?: number;
  totalBytes?: number;
  stage?: 'download' | 'engine' | 'ready';
}

export type PreloadProgressCallback = (progress: PreloadProgress) => void;

const activePreloadAbortControllers = new Map<string, AbortController>();
const inFlightPreloadPromises = new Map<string, Promise<boolean>>();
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
): Promise<boolean> {
  if (typeof window === 'undefined') return true;

  // The default system voice uses device built-in speech engine: NEVER download Piper models or voice packs
  if (personaId === 'system') {
    return true;
  }

  const normalizedLang =
    (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' :
    (lang === 'zh' || lang.startsWith('zh')) ? 'zh' :
    lang.substring(0, 2);

  const personaObj = getVoicePersonaById(personaId);
  if (!personaObj.piperVoice) {
    return true;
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

    if (effectiveSignal.aborted) return false;

    if (!preloadSuccess) {
      console.warn(`[AAC Preload] Preload did not succeed for ${personaId} (${normalizedLang}). Not marking ready.`);
      try {
        localStorage.removeItem(getStorageKey(personaId, normalizedLang));
      } catch {}
      return false;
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
    return true;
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
