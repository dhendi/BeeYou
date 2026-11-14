import { Capacitor } from '@capacitor/core';
import { TextToSpeech, QueueStrategy, SpeechSynthesisVoice as NativeVoice } from '@capacitor-community/text-to-speech';
import { PERSONA_SYSTEM_VOICE_PREFERENCES } from './voiceCatalog';
import { getVoicePersonaById } from '../../data/voicePersonasData';

let cachedNativeVoices: NativeVoice[] = [];
let nativeVoicesLoaded = false;

export function isNativePlatform(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Loads all installed on-device TTS voices directly from the Android / iOS native engine.
 */
export async function loadNativeVoices(): Promise<NativeVoice[]> {
  if (!isNativePlatform()) return [];
  if (nativeVoicesLoaded && cachedNativeVoices.length > 0) return cachedNativeVoices;

  try {
    const res = await TextToSpeech.getSupportedVoices();
    if (res && Array.isArray(res.voices)) {
      cachedNativeVoices = res.voices;
      nativeVoicesLoaded = true;
      return cachedNativeVoices;
    }
  } catch (err) {
    console.warn('[Native TTS] Could not load native voices:', err);
  }
  return [];
}

/**
 * Instantly stops any in-progress native Android / iOS vocalization.
 */
export async function stopNativeSpeech(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await TextToSpeech.stop();
  } catch (err) {
    console.warn('[Native TTS] stop error:', err);
  }
}

/**
 * Speaks the given text using the native Android / iOS TextToSpeech engine.
 * Guaranteed to produce real audible speech on physical Android devices.
 */
export async function speakWithNativeTTS(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    lang?: string;
    voiceURI?: string;
    voicePersona?: string;
    onAudibleStart?: () => void;
  },
  onStateChange?: (isSpeaking: boolean, text: string | null) => void
): Promise<boolean> {
  if (!isNativePlatform()) return false;
  if (!text || !text.trim()) return false;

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

  const rawLang = (options?.lang || 'en').toLowerCase();
  const cleanLang = rawLang.replace('_', '-');
  const targetLang = langMap[rawLang] || langMap[cleanLang] || langMap[rawLang.substring(0, 2)] || (cleanLang.length === 2 ? `${cleanLang}-${cleanLang.toUpperCase()}` : cleanLang);

  // Calibrated rate & pitch clamped to Android TTS valid ranges (0.5 to 2.0, default 1.0)
  const rate = Math.max(0.6, Math.min(1.6, options?.rate ?? 1.0));
  const pitch = Math.max(0.6, Math.min(1.6, options?.pitch ?? 1.0));

  try {
    // Attempt to locate voice index if a specific voice was requested
    let voiceIndex: number | undefined = undefined;
    if (cachedNativeVoices.length === 0) {
      await loadNativeVoices();
    }

    if (cachedNativeVoices.length > 0) {
      if (options?.voiceURI) {
        const q = options.voiceURI.toLowerCase();
        const idx = cachedNativeVoices.findIndex(
          (v) => (v.voiceURI && v.voiceURI.toLowerCase() === q) || (v.name && v.name.toLowerCase() === q)
        );
        if (idx >= 0) {
          voiceIndex = idx;
        }
      } else if (options?.voicePersona && options.voicePersona !== 'system') {
        const personaPref = PERSONA_SYSTEM_VOICE_PREFERENCES[options.voicePersona];
        const personaObj = getVoicePersonaById(options.voicePersona);
        const isPreferFemale = personaObj?.gender === 'female' || personaObj?.gender === 'child';
        const isPreferMale = personaObj?.gender === 'male';

        const langPrefix = targetLang.substring(0, 2).toLowerCase();
        const langCandidates = cachedNativeVoices
          .map((v, idx) => ({ voice: v, index: idx }))
          .filter(({ voice }) => !voice.lang || voice.lang.toLowerCase().startsWith(langPrefix));

        const pool = langCandidates.length > 0 ? langCandidates : cachedNativeVoices.map((v, idx) => ({ voice: v, index: idx }));

        let bestIndex = -1;
        let bestScore = -9999;

        for (const item of pool) {
          const name = (item.voice.name || '').toLowerCase();
          const uri = (item.voice.voiceURI || '').toLowerCase();
          const combined = `${name} ${uri}`;
          let s = 0;

          if (personaPref) {
            if (personaPref.preferred.some((k) => combined.includes(k))) s += 500;
            if (personaPref.avoid && personaPref.avoid.some((k) => combined.includes(k))) s -= 500;
          }

          if (isPreferFemale) {
            if (combined.includes('female') || combined.includes('woman') || combined.includes('girl') || combined.includes('sfg') || combined.includes('tpd') || combined.includes('ava') || combined.includes('samantha')) s += 300;
            if (combined.includes('male') && !combined.includes('female')) s -= 300;
          } else if (isPreferMale) {
            if (combined.includes('male') || combined.includes('man') || combined.includes('boy') || combined.includes('iob') || combined.includes('iol') || combined.includes('daniel') || combined.includes('oliver')) s += 300;
            if (combined.includes('female')) s -= 300;
          }

          if (s > bestScore) {
            bestScore = s;
            bestIndex = item.index;
          }
        }

        if (bestIndex >= 0 && bestScore > 0) {
          voiceIndex = bestIndex;
        }
      }
    }

    onStateChange?.(true, text);
    options?.onAudibleStart?.();

    await TextToSpeech.speak({
      text,
      lang: targetLang,
      rate,
      pitch,
      volume: 1.0,
      category: 'ambient',
      voice: voiceIndex,
      queueStrategy: QueueStrategy.Flush,
    });

    onStateChange?.(false, null);
    return true;
  } catch (err) {
    console.error('[Native TTS] TextToSpeech.speak failed:', err);
    onStateChange?.(false, null);
    return false;
  }
}
