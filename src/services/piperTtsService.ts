/**
 * Speech Engine Interface (System Voice Backend)
 * Piper WebAssembly/neural execution has been removed in favor of
 * zero-latency, instant on-device native system speech synthesis.
 */

export interface PiperProgressInfo {
  percent: number;
  currentPhrase: string;
  loadedBytes: number;
  totalBytes: number;
  stage?: 'download' | 'engine' | 'ready';
}

export function isPiperVoiceReadySync(_personaId?: string, _lang: string = 'en'): boolean {
  return true;
}

export async function isPiperVoiceReady(_personaId?: string, _lang: string = 'en'): Promise<boolean> {
  return true;
}

export async function preloadPiperVoice(
  _personaId?: string,
  _lang: string = 'en',
  onProgress?: (info: PiperProgressInfo) => void
): Promise<boolean> {
  onProgress?.({
    percent: 100,
    currentPhrase: 'Speech engine ready',
    loadedBytes: 1,
    totalBytes: 1,
    stage: 'ready',
  });
  return true;
}

export function resolvePiperVoiceId(_personaId?: string, _lang: string = 'en'): string {
  return '';
}

export async function synthesizeWithPiper(
  _text: string,
  _personaId?: string,
  _lang: string = 'en',
  _timeoutOrOptions?: any,
  _optionsArg?: any
): Promise<ArrayBuffer | null> {
  return null;
}

export function subscribeToPiperVoiceProgress(
  _personaId: string,
  _lang: string = 'en',
  callback: (info: PiperProgressInfo) => void
): () => void {
  callback({
    percent: 100,
    currentPhrase: 'Speech engine ready',
    loadedBytes: 1,
    totalBytes: 1,
    stage: 'ready',
  });
  return () => {};
}

export function clearPiperAudioMemoryCache(): void {}
export function resetPiperExecutionQueue(): void {}
export function resetPiperInstance(): void {}
export function getActivePiperVoiceId(): string | null {
  return null;
}
export function getLastPiperTimings(): { onnxInferenceMs: number; phonemizeMs: number } {
  return { onnxInferenceMs: 0, phonemizeMs: 0 };
}
