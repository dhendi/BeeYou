import { Capacitor } from '@capacitor/core';
import { enableSilentModePlayback, isAppleIOS } from './context';
import { getLanguage } from '../../services/translator';
import { getVoicePersonaById } from '../../data/voicePersonasData';
import { getAvailableVoices, getBestSystemVoice, findClosestSystemVoice } from './voiceCatalog';

export const activeUtterancesSet = new Set<SpeechSynthesisUtterance>();
export let activeUtterance: SpeechSynthesisUtterance | null = null;

let pendingSpeakTimeout: any = null;
let lastSpokenTextNormalized = '';
let lastSpokenTimestamp = 0;

if (typeof window !== 'undefined') {
  (window as any).__beeyouUtterances = activeUtterancesSet;
}

export function stopBrowserSpeech(): void {
  if (pendingSpeakTimeout) {
    clearTimeout(pendingSpeakTimeout);
    pendingSpeakTimeout = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    activeUtterancesSet.forEach((u) => {
      try {
        (u as any).__beeyouCancelled = true;
      } catch {}
    });
    const hadActiveUtterance = activeUtterance !== null;
    if (activeUtterance) {
      (activeUtterance as any).__beeyouCancelled = true;
    }
    // Only cancel if our application actually had an active utterance speaking
    // This avoids triggering Chromium's IPC cancellation bug when the engine is idle
    if (hadActiveUtterance) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    try {
      window.speechSynthesis.resume();
    } catch {}
    activeUtterance = null;
    activeUtterancesSet.clear();
  }
}

/**
 * On-Device Web Speech API Engine with Priority for Non-Robotic Fluid Voices
 * Fully calibrated and hardened for Android Chrome, iOS Safari, and Desktop.
 */
function normalizeTextForUtterance(text: string): string {
  const trimmed = text.trim();
  if (trimmed === 'I' || trimmed === 'i' || /^i[.?!]?$/i.test(trimmed)) {
    return 'eye';
  }
  // Prevent iOS Safari AVFoundation from announcing metadata like "capital A", "capital B", etc.
  if (/^[A-Z]$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return text;
}

export function speakWithBrowserSpeechSynthesis(
  formattedText: string,
  options?: {
    rate?: number;
    pitch?: number;
    voiceURI?: string;
    lang?: string;
    voicePersona?: string;
    force?: boolean;
    onAudibleStart?: () => void;
  },
  onStateChange?: (isSpeaking: boolean, text: string | null) => void
): Promise<boolean> {
  // Use modern WebKit AudioSession API if available (does not play audio elements that steal speech focus)
  if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
    try {
      (navigator as any).audioSession.type = 'playback';
    } catch {}
  }

  return new Promise((resolve) => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      onStateChange?.(false, null);
      resolve(false);
      return;
    }

    if (!formattedText || typeof formattedText !== 'string' || !formattedText.trim()) {
      resolve(false);
      return;
    }

    // Double-tap bounce protection: ignore rapid duplicate clicks on the exact same word within 50ms (jitter guard),
    // but allow deliberate repeat words (or when force is true).
    const normText = formattedText.trim().toLowerCase();
    const now = Date.now();
    const debounceWindow = options?.force ? 0 : 50;
    if (normText === lastSpokenTextNormalized && now - lastSpokenTimestamp < debounceWindow) {
      resolve(true);
      return;
    }
    lastSpokenTextNormalized = normText;
    lastSpokenTimestamp = now;

    try {
      // 1. Wake up / unpause SpeechSynthesis unconditionally
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {}

      // 2. Create and retain utterance to prevent GC bug
      const textToSpeak = normalizeTextForUtterance(formattedText);
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      activeUtterance = utterance;
      activeUtterancesSet.add(utterance);

      // Natural Human Cadence Calibration
      utterance.pitch = Math.max(0.5, Math.min(1.85, options?.pitch ?? 1.0));

      const cleanWord = textToSpeak.toLowerCase().replace(/[^a-z0-9]/g, '');
      const isSingleWord = !textToSpeak.trim().includes(' ');
      const isShortWord = isSingleWord && (cleanWord.length <= 4 || ['water', 'drink', 'please', 'hello', 'thank'].includes(cleanWord));
      // Calibrated measured pacing for isolated single AAC words (e.g. "I", "My", "Me", "Want", "Drink")
      // so vowels & diphthongs articulate clearly with natural resonance without rushing past
      const pacingMultiplier = isShortWord ? 0.84 : (isSingleWord ? 0.90 : 1.0);
      const baseRate = options?.rate ?? 0.96;
      utterance.rate = Math.max(0.55, Math.min(1.4, baseRate * pacingMultiplier));

      const langMap: Record<string, string> = {
        en: 'en-US',
        es: 'es-ES',
        fr: 'fr-FR',
        fr_ca: 'fr-CA',
        de: 'de-DE',
        it: 'it-IT',
        pt: 'pt-BR',
        el: 'el-GR',
        ru: 'ru-RU',
        vi: 'vi-VN',
        zh: 'zh-CN',
        ja: 'ja-JP',
        ko: 'ko-KR',
      };
      const personaObj = getVoicePersonaById(options?.voicePersona);
      const personaLang = personaObj?.language && personaObj.language !== 'all' ? personaObj.language : undefined;
      const explicitLang = (options?.lang && options.lang !== 'en') ? options.lang : undefined;
      const currentAppLang = explicitLang || (options?.lang) || personaLang || getLanguage() || 'en';
      const targetLang = langMap[currentAppLang] || langMap[currentAppLang.substring(0, 2)] || 'en-US';
      utterance.lang = targetLang;

      // Select system voice if available
      let voices = getAvailableVoices();
      if ((!voices || voices.length === 0) && 'speechSynthesis' in window) {
        voices = window.speechSynthesis.getVoices();
      }

      if (voices && voices.length > 0) {
        const rawPrefix = currentAppLang === 'fr_ca' ? 'fr_ca' : targetLang.substring(0, 2);
        const targetPrefix = rawPrefix.split(/[-_]/)[0];
        const resolvedVoice = findClosestSystemVoice(
          options?.voiceURI,
          targetPrefix,
          options?.voicePersona || 'system'
        );
        try {
          if (resolvedVoice) {
            utterance.voice = resolvedVoice;
            if (resolvedVoice.lang) utterance.lang = resolvedVoice.lang;
          } else if (voices.length > 0) {
            const fallbackVoice = getBestSystemVoice(targetPrefix, options?.voicePersona || 'system');
            if (fallbackVoice) {
              utterance.voice = fallbackVoice;
              if (fallbackVoice.lang) utterance.lang = fallbackVoice.lang;
            } else if (targetPrefix === 'en') {
              const genericVoice = voices[0];
              if (genericVoice) {
                utterance.voice = genericVoice;
                if (genericVoice.lang) utterance.lang = genericVoice.lang;
              }
            }
          }
        } catch (voiceErr) {
          console.warn('[AAC Speech] Could not set utterance.voice directly, falling back to default voice:', voiceErr);
        }
      }

      let started = false;
      let finished = false;
      let startWatchdogTimer: any = null;

      const cleanup = (success: boolean) => {
        if (finished) return;
        finished = true;
        if (startWatchdogTimer) {
          clearTimeout(startWatchdogTimer);
          startWatchdogTimer = null;
        }
        activeUtterancesSet.delete(utterance);
        if (activeUtterance === utterance) {
          activeUtterance = null;
        }
        onStateChange?.(false, null);
        resolve(success);
      };

      utterance.onstart = () => {
        if ((utterance as any).__beeyouCancelled) return;
        started = true;
        if (startWatchdogTimer) {
          clearTimeout(startWatchdogTimer);
          startWatchdogTimer = null;
        }
        onStateChange?.(true, formattedText);
        options?.onAudibleStart?.();
      };

      utterance.onend = () => {
        cleanup(true);
      };

      utterance.onerror = (err) => {
        const errorType = (err as any)?.error;
        if ((utterance as any).__beeyouCancelled) {
          cleanup(false);
          return;
        }

        // Chromium cancel race protection: if cancelled / interrupted without intentional user cancel,
        // retry once cleanly after a brief tick
        if ((errorType === 'interrupted' || errorType === 'canceled') && !finished) {
          try {
            const retryUtterance = new SpeechSynthesisUtterance(textToSpeak);
            retryUtterance.lang = utterance.lang;
            retryUtterance.pitch = utterance.pitch;
            retryUtterance.rate = utterance.rate;
            if (utterance.voice) retryUtterance.voice = utterance.voice;
            activeUtterancesSet.add(retryUtterance);
            activeUtterance = retryUtterance;
            retryUtterance.onstart = () => {
              started = true;
              if (startWatchdogTimer) {
                clearTimeout(startWatchdogTimer);
                startWatchdogTimer = null;
              }
              onStateChange?.(true, formattedText);
              options?.onAudibleStart?.();
            };
            retryUtterance.onend = () => {
              activeUtterancesSet.delete(retryUtterance);
              cleanup(true);
            };
            retryUtterance.onerror = () => {
              activeUtterancesSet.delete(retryUtterance);
              cleanup(false);
            };
            setTimeout(() => {
              if (!finished && !(retryUtterance as any).__beeyouCancelled) {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                window.speechSynthesis.speak(retryUtterance);
              }
            }, 35);
            return;
          } catch {}
        }
        cleanup(false);
      };

      // Start Watchdog: if native speech engine silently drops or hangs on utterance.speak(),
      // wait a safe window before releasing fallback, without firing destructive cancel commands
      const watchdogMs = isAppleIOS() ? 1500 : 7000;
      startWatchdogTimer = setTimeout(() => {
        if (!started && !finished) {
          console.warn('[AAC Speech] SpeechSynthesis did not start within window, releasing fallback');
          (utterance as any).__beeyouCancelled = true;
          cleanup(false);
        }
      }, watchdogMs);

      // Watchdog timeout in case onend never fires on buggy Android Chrome versions
      const approxDurationMs = Math.max(3000, (formattedText.split(' ').length / 1.2) * 1000 + 4000);
      setTimeout(() => {
        if (!finished && activeUtterance === utterance) {
          cleanup(started);
        }
      }, approxDurationMs);

      // CRITICAL FOR BROWSER AUTOPLAY & HARDWARE ACTIVATION:
      // Dispatch speak() synchronously directly inside the user gesture activation callstack.
      // Wrapping speak() in setTimeout causes Chrome/Edge to drop transient user activation,
      // which silently blocks audio playback on real user devices.
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {}

      try {
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error('[AAC Speech] window.speechSynthesis.speak error:', err);
        cleanup(false);
        return;
      }

      // Secondary un-pause guard for WebKit and Chromium background threads.
      // On iOS Safari, if the speech queue was idle, a resume() kick triggers the native AVFoundation engine
      setTimeout(() => {
        if (!started && !finished && typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {}
        }
      }, isAppleIOS() ? 20 : 40);
    } catch (e) {
      console.error('[AAC Speech] SpeechSynthesis error:', e);
      onStateChange?.(false, null);
      resolve(false);
    }
  });
}
