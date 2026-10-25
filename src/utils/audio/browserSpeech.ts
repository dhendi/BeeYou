import { Capacitor } from '@capacitor/core';
import { enableSilentModePlayback } from './context';
import { getLanguage } from '../../services/translator';
import { getAvailableVoices, getBestSystemVoice } from './voiceCatalog';

export const activeUtterancesSet = new Set<SpeechSynthesisUtterance>();
export let activeUtterance: SpeechSynthesisUtterance | null = null;

let pendingSpeakTimeout: any = null;
let lastCancelTimestamp = 0;
let lastSpokenTextNormalized = '';
let lastSpokenTimestamp = 0;

if (typeof window !== 'undefined') {
  (window as any).__beeyouUtterances = activeUtterancesSet;
}

export function isBrowserSpeaking(): boolean {
  return Boolean(activeUtterance) || (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking);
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
    if (activeUtterance) {
      (activeUtterance as any).__beeyouCancelled = true;
    }
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        lastCancelTimestamp = Date.now();
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {}
    activeUtterance = null;
    activeUtterancesSet.clear();
  }
}

/**
 * On-Device Web Speech API Engine with Priority for Non-Robotic Fluid Voices
 * Fully calibrated and hardened for Android Chrome, iOS Safari, and Desktop.
 */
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
  enableSilentModePlayback();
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
      // 1. Wake up / unpause SpeechSynthesis
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      // 2. Create and retain utterance to prevent GC bug
      const utterance = new SpeechSynthesisUtterance(formattedText);
      activeUtterance = utterance;
      activeUtterancesSet.add(utterance);

      // Natural Human Cadence Calibration
      utterance.pitch = Math.max(0.5, Math.min(1.85, options?.pitch ?? 1.0));
      utterance.rate = Math.max(0.55, Math.min(1.4, options?.rate ?? 0.96));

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
      const currentAppLang = (options?.lang && options.lang !== 'en') ? options.lang : (getLanguage() || options?.lang || 'en');
      const targetLang = langMap[currentAppLang] || langMap[currentAppLang.substring(0, 2)] || 'en-US';
      utterance.lang = targetLang;

      // Select system voice if available
      let voices = getAvailableVoices();
      if ((!voices || voices.length === 0) && 'speechSynthesis' in window) {
        voices = window.speechSynthesis.getVoices();
      }

      if (options?.voiceURI && voices && voices.length > 0) {
        const query = options.voiceURI.trim().toLowerCase();
        const explicit = voices.find(
          (v) =>
            v.voiceURI.toLowerCase() === query ||
            v.name.toLowerCase() === query ||
            v.voiceURI.toLowerCase().includes(query) ||
            v.name.toLowerCase().includes(query)
        );
        if (explicit) {
          const vLang = explicit.lang.toLowerCase();
          const tPrefix = (options?.lang || 'en').toLowerCase();
          if (
            tPrefix === 'en' ||
            vLang.startsWith(tPrefix) ||
            (tPrefix === 'fr_ca' && vLang.startsWith('fr'))
          ) {
            utterance.voice = explicit;
            utterance.lang = explicit.lang;
          }
        }
      }

      if (!utterance.voice && voices && voices.length > 0) {
        const targetPrefix = 
          currentAppLang === 'fr_ca' ? 'fr_ca' :
          targetLang.substring(0, 2);
        const bestVoice = getBestSystemVoice(targetPrefix, options?.voicePersona || 'system');
        if (bestVoice) {
          utterance.voice = bestVoice;
          utterance.lang = bestVoice.lang;
        } else if (targetPrefix === 'en' && voices.length > 0) {
          const fallbackVoice = getBestSystemVoice('en', options?.voicePersona || 'system') || voices[0];
          if (fallbackVoice) {
            utterance.voice = fallbackVoice;
            utterance.lang = fallbackVoice.lang;
          }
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
            const retryUtterance = new SpeechSynthesisUtterance(formattedText);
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
      // wait a safe 2000ms window before releasing fallback, without firing destructive cancel commands
      startWatchdogTimer = setTimeout(() => {
        if (!started && !finished) {
          console.warn('[AAC Speech] SpeechSynthesis did not start within window, releasing fallback');
          (utterance as any).__beeyouCancelled = true;
          cleanup(false);
        }
      }, 2000);

      // Watchdog timeout in case onend never fires on buggy Android Chrome versions
      const approxDurationMs = Math.max(2500, (formattedText.split(' ').length / 1.5) * 1000 + 3500);
      setTimeout(() => {
        if (!finished && activeUtterance === utterance) {
          cleanup(started);
        }
      }, approxDurationMs);

      // Safe dispatch: ensure cancel has flushed through Chromium's IPC before speaking
      if (pendingSpeakTimeout) {
        clearTimeout(pendingSpeakTimeout);
        pendingSpeakTimeout = null;
      }

      const timeSinceCancel = Date.now() - lastCancelTimestamp;
      const minDelay = 35;
      const dispatchDelay = Math.max(10, minDelay - timeSinceCancel);

      const dispatchSpeech = () => {
        if (finished || (utterance as any).__beeyouCancelled) {
          cleanup(false);
          return;
        }
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utterance);
          setTimeout(() => {
            if (!started && !finished && window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          }, 40);
        } catch (err) {
          console.error('[AAC Speech] Speech dispatch error:', err);
          cleanup(false);
        }
      };

      pendingSpeakTimeout = setTimeout(dispatchSpeech, dispatchDelay);
    } catch (e) {
      console.error('[AAC Speech] SpeechSynthesis error:', e);
      onStateChange?.(false, null);
      resolve(false);
    }
  });
}
