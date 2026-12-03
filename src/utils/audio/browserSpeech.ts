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
let lastBrowserSpeechCancelAt = 0;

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
    const shouldCancel =
      hadActiveUtterance ||
      Boolean(window.speechSynthesis.speaking) ||
      Boolean(window.speechSynthesis.pending);
    if (shouldCancel) {
      try {
        window.speechSynthesis.cancel();
        lastBrowserSpeechCancelAt = Date.now();
      } catch {}
    }
    try {
      window.speechSynthesis.resume();
    } catch {}
    activeUtterance = null;
    activeUtterancesSet.clear();
    try {
      (window as any).__beeyouActiveUtterance = null;
    } catch {}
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
      utterance.volume = 1;
      activeUtterance = utterance;
      activeUtterancesSet.add(utterance);
      try {
        (window as any).__beeyouActiveUtterance = utterance;
      } catch {}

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
        'fr-ca': 'fr-CA',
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
      const explicitLang = (options?.lang && options.lang.toLowerCase() !== 'en') ? options.lang : undefined;
      const currentAppLang = explicitLang || (options?.lang) || personaLang || getLanguage() || 'en';
      const cleanedTag = currentAppLang.replace('_', '-');
      const hasRegionalSubtag = /^[a-z]{2,3}-[a-z0-9]{2,8}/i.test(cleanedTag);
      const formattedRegionalLang = hasRegionalSubtag
        ? cleanedTag
            .split('-')
            .map((part, idx) => (idx === 0 ? part.toLowerCase() : part.length === 2 ? part.toUpperCase() : part))
            .join('-')
        : undefined;
      const lowerLang = currentAppLang.toLowerCase();
      const targetLang =
        formattedRegionalLang ||
        langMap[lowerLang] ||
        langMap[lowerLang.substring(0, 2)] ||
        'en-US';
      utterance.lang = targetLang;

      // Select system voice if available
      let voices = getAvailableVoices();
      if ((!voices || voices.length === 0) && 'speechSynthesis' in window) {
        voices = window.speechSynthesis.getVoices();
      }

      if (voices && voices.length > 0) {
        const rawPrefix = (currentAppLang === 'fr_ca' || currentAppLang === 'fr-ca') ? 'fr_ca' : targetLang.substring(0, 2);
        const resolvedVoice = findClosestSystemVoice(
          options?.voiceURI,
          rawPrefix,
          options?.voicePersona || 'system'
        );
        try {
          if (resolvedVoice) {
            utterance.voice = resolvedVoice;
            if (resolvedVoice.lang) utterance.lang = resolvedVoice.lang;
          } else if (voices.length > 0) {
            const fallbackVoice = getBestSystemVoice(rawPrefix, options?.voicePersona || 'system');
            if (fallbackVoice) {
              utterance.voice = fallbackVoice;
              if (fallbackVoice.lang) utterance.lang = fallbackVoice.lang;
            } else if (rawPrefix.startsWith('en')) {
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
      let durationWatchdogTimer: any = null;
      let voiceFallbackAttempted = false;

      const clearTimers = () => {
        if (startWatchdogTimer) {
          clearTimeout(startWatchdogTimer);
          startWatchdogTimer = null;
        }
        if (durationWatchdogTimer) {
          clearTimeout(durationWatchdogTimer);
          durationWatchdogTimer = null;
        }
      };

      const cleanup = (success: boolean, targetUtterance: SpeechSynthesisUtterance = utterance) => {
        if (finished) return;
        finished = true;
        clearTimers();
        activeUtterancesSet.delete(utterance);
        activeUtterancesSet.delete(targetUtterance);
        if (activeUtterance === utterance || activeUtterance === targetUtterance) {
          activeUtterance = null;
          try {
            (window as any).__beeyouActiveUtterance = null;
          } catch {}
        }
        onStateChange?.(false, null);
        resolve(success);
      };

      const clearStuckNativeQueue = () => {
        try {
          if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
            window.speechSynthesis.cancel();
            lastBrowserSpeechCancelAt = Date.now();
          }
        } catch {}
      };

      // If an explicit system voice (e.g. un-downloaded regional iOS voice) stalls or errors,
      // retry once without forcing utterance.voice so the OS default voice speaks cleanly.
      const retryWithDefaultSystemVoice = (): boolean => {
        if (voiceFallbackAttempted || finished || !utterance.voice) return false;
        voiceFallbackAttempted = true;
        clearTimers();
        (utterance as any).__beeyouCancelled = true;
        activeUtterancesSet.delete(utterance);
        try {
          const fallbackUtterance = new SpeechSynthesisUtterance(textToSpeak);
          fallbackUtterance.lang = targetLang || 'en-US';
          fallbackUtterance.pitch = utterance.pitch;
          fallbackUtterance.rate = utterance.rate;
          fallbackUtterance.volume = 1;
          activeUtterancesSet.add(fallbackUtterance);
          activeUtterance = fallbackUtterance;
          try {
            (window as any).__beeyouActiveUtterance = fallbackUtterance;
          } catch {}

          fallbackUtterance.onstart = () => {
            if ((fallbackUtterance as any).__beeyouCancelled) return;
            started = true;
            clearTimers();
            onStateChange?.(true, formattedText);
            options?.onAudibleStart?.();
          };
          fallbackUtterance.onend = () => cleanup(true, fallbackUtterance);
          fallbackUtterance.onerror = () => {
            clearStuckNativeQueue();
            cleanup(false, fallbackUtterance);
          };

          clearStuckNativeQueue();
          pendingSpeakTimeout = setTimeout(() => {
            pendingSpeakTimeout = null;
            if (!finished && !(fallbackUtterance as any).__beeyouCancelled) {
              try {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                window.speechSynthesis.speak(fallbackUtterance);
                startWatchdogTimer = setTimeout(() => {
                  if (!started && !finished) {
                    (fallbackUtterance as any).__beeyouCancelled = true;
                    clearStuckNativeQueue();
                    cleanup(false, fallbackUtterance);
                  }
                }, isAppleIOS() ? 1500 : 4000);
              } catch {
                cleanup(false, fallbackUtterance);
              }
            }
          }, 55);
          return true;
        } catch {
          return false;
        }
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
            retryUtterance.volume = 1;
            if (utterance.voice) retryUtterance.voice = utterance.voice;
            activeUtterancesSet.add(retryUtterance);
            activeUtterance = retryUtterance;
            try {
              (window as any).__beeyouActiveUtterance = retryUtterance;
            } catch {}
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
              cleanup(true, retryUtterance);
            };
            retryUtterance.onerror = () => {
              activeUtterancesSet.delete(retryUtterance);
              if (!retryWithDefaultSystemVoice()) {
                cleanup(false, retryUtterance);
              }
            };
            pendingSpeakTimeout = setTimeout(() => {
              pendingSpeakTimeout = null;
              if (!finished && !(retryUtterance as any).__beeyouCancelled) {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                window.speechSynthesis.speak(retryUtterance);
              }
            }, 45);
            return;
          } catch {}
        }

        if (retryWithDefaultSystemVoice()) {
          return;
        }
        clearStuckNativeQueue();
        cleanup(false);
      };

      const dispatchPrimaryUtterance = () => {
        if (finished || (utterance as any).__beeyouCancelled) return;

        // Start Watchdog: if an explicit voice hangs on iOS, fall back to default system voice before giving up
        const hasExplicitVoice = Boolean(utterance.voice);
        const watchdogMs = isAppleIOS() ? (hasExplicitVoice ? 950 : 1500) : (hasExplicitVoice ? 3500 : 7000);
        startWatchdogTimer = setTimeout(() => {
          if (!started && !finished) {
            if (retryWithDefaultSystemVoice()) {
              console.warn('[AAC Speech] Selected voice did not start cleanly, retrying with system default voice');
              return;
            }
            console.warn('[AAC Speech] SpeechSynthesis did not start within window, releasing fallback');
            (utterance as any).__beeyouCancelled = true;
            clearStuckNativeQueue();
            cleanup(false);
          }
        }, watchdogMs);

        // Watchdog timeout in case onend never fires on buggy mobile WebViews
        const approxDurationMs = Math.max(3000, (formattedText.split(' ').length / 1.2) * 1000 + 4000);
        durationWatchdogTimer = setTimeout(() => {
          if (!finished) {
            cleanup(started);
          }
        }, approxDurationMs);

        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch {}

        try {
          window.speechSynthesis.speak(utterance);
        } catch (err) {
          console.error('[AAC Speech] window.speechSynthesis.speak error:', err);
          if (!retryWithDefaultSystemVoice()) {
            cleanup(false);
          }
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
      };

      // CRITICAL FOR IOS SAFARI: When cancel() just ran synchronously on the same turn,
      // wait briefly so WebKit's native teardown does not drop the incoming utterance.
      // When the queue was already idle, dispatch synchronously inside the user gesture.
      const recentlyCancelled = Date.now() - lastBrowserSpeechCancelAt < 65;
      if (isAppleIOS() && recentlyCancelled) {
        pendingSpeakTimeout = setTimeout(() => {
          pendingSpeakTimeout = null;
          dispatchPrimaryUtterance();
        }, 55);
      } else {
        dispatchPrimaryUtterance();
      }
    } catch (e) {
      console.error('[AAC Speech] SpeechSynthesis error:', e);
      onStateChange?.(false, null);
      resolve(false);
    }
  });
}
