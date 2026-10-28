import { PronunciationOverride } from '../types';

export const STORAGE_KEY_PRONUNCIATION_OVERRIDES = 'beeyou_pronunciation_overrides';

export const DEFAULT_PRONUNCIATION_OVERRIDES: PronunciationOverride[] = [
  { id: 'default-1', word: 'AAC', phoneticReplacement: 'A-A-C', enabled: true },
  { id: 'default-2', word: 'PECS', phoneticReplacement: 'pecks', enabled: true },
  { id: 'default-3', word: 'BeeYou', phoneticReplacement: 'Bee You', enabled: true },
];

/**
 * Loads pronunciation dictionary overrides from localStorage.
 */
export function loadPronunciationOverrides(): PronunciationOverride[] {
  if (typeof window === 'undefined') return DEFAULT_PRONUNCIATION_OVERRIDES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PRONUNCIATION_OVERRIDES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn('[Pronunciation] Failed to parse overrides:', err);
  }
  return DEFAULT_PRONUNCIATION_OVERRIDES;
}

/**
 * Saves pronunciation dictionary overrides to localStorage and dispatches a change event.
 */
export function savePronunciationOverrides(overrides: PronunciationOverride[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_PRONUNCIATION_OVERRIDES, JSON.stringify(overrides));
    window.dispatchEvent(new CustomEvent('beeyou_pronunciation_changed', { detail: overrides }));
  } catch (err) {
    console.warn('[Pronunciation] Failed to save overrides:', err);
  }
}

/**
 * Applies active pronunciation dictionary overrides to a text string before speaking.
 * Uses exact whole-word regex matching (case-insensitive) to prevent partial word collisions.
 */
export function applyPronunciationOverrides(
  text: string,
  customOverrides?: PronunciationOverride[]
): string {
  if (!text || typeof text !== 'string') return text;
  const list = customOverrides || loadPronunciationOverrides();
  if (!list || list.length === 0) return text;

  let transformed = text;
  for (const item of list) {
    if (!item.enabled || !item.word.trim() || !item.phoneticReplacement.trim()) continue;

    try {
      // Escape special characters in the source word
      const escapedWord = item.word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Match word boundaries: \bWORD\b
      const regex = new RegExp(`\\b${escapedWord}\\b`, 'gi');
      transformed = transformed.replace(regex, item.phoneticReplacement.trim());
    } catch {
      // Fallback simple replace if regex fails
      transformed = transformed.split(item.word.trim()).join(item.phoneticReplacement.trim());
    }
  }

  return transformed;
}
