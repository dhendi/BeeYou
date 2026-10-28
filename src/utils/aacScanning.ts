import {
  SwitchScanningConfig,
  SwitchScanMode,
  SwitchScanPattern,
  STORAGE_KEYS,
} from '../types/aac';

export type { SwitchScanningConfig, SwitchScanMode, SwitchScanPattern };

export const DEFAULT_SCANNING_CONFIG: SwitchScanningConfig = {
  enabled: false,
  mode: 'auto',
  pattern: 'row_column',
  speedMs: 1200,
  auditoryCueing: true,
  auditoryVolume: 0.35,
  switch1Key: 'Space',
  switch2Key: 'Enter',
};

/**
 * Loads Switch Scanning configuration from localStorage.
 */
export function loadScanningConfig(): SwitchScanningConfig {
  if (typeof window === 'undefined') return DEFAULT_SCANNING_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SWITCH_SCANNING_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SCANNING_CONFIG,
        ...parsed,
      };
    }
  } catch (err) {
    console.error('Failed to load switch scanning config:', err);
  }
  return DEFAULT_SCANNING_CONFIG;
}

/**
 * Saves Switch Scanning configuration to localStorage and dispatches an event.
 */
export function saveScanningConfig(config: SwitchScanningConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.SWITCH_SCANNING_CONFIG, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('beeyou_switch_scanning_changed', { detail: config }));
  } catch (err) {
    console.error('Failed to save switch scanning config:', err);
  }
}

/**
 * Speaks an auditory cue softly (e.g. for earphone/whisper scanning before activation).
 */
export function playAuditoryCue(text: string, volume: number = 0.35): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = text.replace(/[^a-zA-Z0-9\s]/g, '').trim();
    if (!clean) return;
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.volume = Math.max(0.1, Math.min(volume, 1.0));
    utterance.rate = 1.15;
    window.speechSynthesis.speak(utterance);
  } catch {}
}

/**
 * Returns a user-friendly label for switch trigger keys.
 */
export function formatSwitchKeyLabel(code: string): string {
  switch (code) {
    case 'Space':
      return 'Spacebar';
    case 'Enter':
      return 'Enter / Return';
    case 'Digit1':
      return 'Number 1';
    case 'Digit2':
      return 'Number 2';
    case 'ArrowRight':
      return 'Right Arrow';
    case 'ArrowDown':
      return 'Down Arrow';
    default:
      return code;
  }
}
