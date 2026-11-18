import { AppSettings } from '../types';
import { STORAGE_KEY } from '../context/appContextTypes';

/**
 * Builds the space-separated accessibility CSS class list for root containers.
 */
export function getAccessibilityClasses(settings?: Partial<AppSettings> | null): string {
  if (!settings) return '';
  return [
    settings.highContrast ? 'beeyou-high-contrast' : '',
    settings.textSize === 'large' ? 'beeyou-text-large' : settings.textSize === 'extra_large' ? 'beeyou-text-xl' : '',
    settings.dyslexiaFont ? 'beeyou-dyslexia-font' : '',
    settings.largeButtonMode ? 'beeyou-large-targets' : '',
    settings.reduceMotion ? 'beeyou-reduce-motion' : '',
  ].filter(Boolean).join(' ');
}

/**
 * Synchronizes persisted or updated accessibility preferences onto both
 * document.documentElement and document.body so all views (child, caregiver,
 * onboarding, and portalled modals) inherit styles uniformly.
 */
export function applyAccessibilityPreferences(settings?: Partial<AppSettings> | null): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const body = document.body;

  const textSize = settings?.textSize || 'standard';
  const dyslexia = Boolean(settings?.dyslexiaFont);
  const highContrast = Boolean(settings?.highContrast);
  const reduceMotion = Boolean(settings?.reduceMotion);
  const largeTargets = Boolean(settings?.largeButtonMode);

  // Set data attributes
  root.setAttribute('data-text-size', textSize);
  root.setAttribute('data-dyslexia', dyslexia ? 'true' : 'false');
  root.setAttribute('data-high-contrast', highContrast ? 'true' : 'false');
  root.setAttribute('data-reduce-motion', reduceMotion ? 'true' : 'false');
  root.setAttribute('data-large-targets', largeTargets ? 'true' : 'false');

  if (body) {
    body.setAttribute('data-text-size', textSize);
    body.setAttribute('data-dyslexia', dyslexia ? 'true' : 'false');
    body.setAttribute('data-high-contrast', highContrast ? 'true' : 'false');
    body.setAttribute('data-reduce-motion', reduceMotion ? 'true' : 'false');
    body.setAttribute('data-large-targets', largeTargets ? 'true' : 'false');
  }

  // Set standard accessibility class toggles
  const syncClass = (cls: string, active: boolean) => {
    root.classList.toggle(cls, active);
    if (body) body.classList.toggle(cls, active);
  };

  syncClass('beeyou-high-contrast', highContrast);
  syncClass('beeyou-dyslexia-font', dyslexia);
  syncClass('beeyou-reduce-motion', reduceMotion);
  syncClass('beeyou-large-targets', largeTargets);
  syncClass('beeyou-text-large', textSize === 'large');
  syncClass('beeyou-text-xl', textSize === 'extra_large');
}

/**
 * Reads persisted settings from localStorage and applies them immediately
 * upon script evaluation/app boot before first paint.
 */
export function initAccessibilityPreferences(): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.settings) {
        applyAccessibilityPreferences(parsed.settings);
        return;
      }
    }

    const legacyRaw = localStorage.getItem('beeyou_app_settings');
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      applyAccessibilityPreferences(parsed);
      return;
    }
  } catch {}

  applyAccessibilityPreferences(null);
}
