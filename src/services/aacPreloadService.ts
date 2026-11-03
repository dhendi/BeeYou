import { getVoicePersonaById, TTS_GENERATION_VERSION } from '../data/voicePersonasData';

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

/**
 * Checks whether speech tiles for this voice persona and language are pre-cached and ready for instant playback.
 * Always true for native system voice.
 */
export function isVoicePackLoaded(_personaId: string = 'system', _lang: string = 'en'): boolean {
  return true;
}

export function markVoicePackLoaded(_personaId: string = 'system', _lang: string = 'en'): void {}

export async function preloadVoicePack(
  _personaId: string = 'system',
  _lang: string = 'en',
  onProgress?: PreloadProgressCallback
): Promise<boolean> {
  onProgress?.({
    loaded: 1,
    total: 1,
    percent: 100,
    currentPhrase: 'Ready',
    loadedBytes: 1,
    totalBytes: 1,
    stage: 'ready',
  });
  return true;
}

export function subscribeToPreloadProgress(
  _personaId: string,
  _lang: string = 'en',
  callback: PreloadProgressCallback
): () => void {
  callback({
    loaded: 1,
    total: 1,
    percent: 100,
    currentPhrase: 'Ready',
    loadedBytes: 1,
    totalBytes: 1,
    stage: 'ready',
  });
  return () => {};
}

export function abortPreload(_personaId: string, _lang: string): void {}
