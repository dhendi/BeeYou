/**
 * Automated Cache & Service Worker Invalidation for BeeYou Releases.
 *
 * Ensures all connected devices (especially mobile Safari and standalone iOS PWAs)
 * immediately purge stale bundles, precached legacy components, and obsolete
 * Gemini voice references upon a new app release.
 */

import { purgeLegacyApiCaches } from './pwaCacheCleaner';

export const APP_RELEASE_VERSION = 'v1.0.4-20261103';
const RELEASE_KEY = 'beeyou_release_version';

export async function runReleaseAutoCacheBust(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    const currentInstalled = localStorage.getItem(RELEASE_KEY);
    if (currentInstalled === APP_RELEASE_VERSION) {
      await purgeLegacyApiCaches();
      return;
    }

    const isReturningUser = Boolean(
      currentInstalled ||
      localStorage.getItem('beeyou_app_state_v1') ||
      localStorage.getItem('beeyou_onboarding_completed') ||
      localStorage.getItem('beeyou_user_role') ||
      localStorage.getItem('beeyou_voice_persona')
    );

    // 1. Mark the new release version immediately so we never enter a reload loop
    localStorage.setItem(RELEASE_KEY, APP_RELEASE_VERSION);

    // 2. Migrate any legacy voice persona IDs to official native system voice
    try {
      const STORAGE_KEY = 'beeyou_app_state_v1';
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.settings?.voicePersona && parsed.settings.voicePersona !== 'system') {
          const old = parsed.settings.voicePersona.toLowerCase();
          if (old !== 'child_friendly' && old !== 'youth_cadence' && old !== 'calm_soothing' && old !== 'clear_narrator') {
            parsed.settings.voicePersona = 'system';
            localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          }
        }
      }
      const standalone = localStorage.getItem('beeyou_voice_persona');
      if (standalone && !['system', 'child_friendly', 'youth_cadence', 'calm_soothing', 'clear_narrator'].includes(standalone)) {
        localStorage.setItem('beeyou_voice_persona', 'system');
      }
    } catch (e) {
      console.warn('Storage migration notice:', e);
    }

    // 3. Purge only explicitly identified obsolete or sensitive caches
    // Keeps service-worker registration, offline AAC artwork, routines, locales, sounds,
    // symbols, and precached app-shell assets 100% intact without breaking offline usage.
    if ('caches' in window) {
      await purgeLegacyApiCaches();
    }
  } catch (err) {
    console.warn('[BeeYou] Cache bust notice:', err);
  }
}

runReleaseAutoCacheBust().catch(() => {});
purgeLegacyApiCaches().catch(() => {});
