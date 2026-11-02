import { playChime } from './chimes';
import { Capacitor } from '@capacitor/core';
import { getAudioContext, enableSilentModePlayback, unlockAudioHardwareNode, isAppleIOS } from './context';
import { getVoicePersonaById, getDefaultVoicePersonaForLanguage } from '../../data/voicePersonasData';
import { getLanguage } from '../../services/translator';
import {
  synthesizeWithPiper,
  resolvePiperVoiceId,
  isPiperVoiceReadySync,
  isPiperVoiceReady,
  preloadPiperVoice,
  getLastPiperTimings,
} from '../../services/piperTtsService';

// Audio submodules
import { formatForNaturalSpeech } from './speechFormatter';
import { applyPronunciationOverrides } from '../pronunciationOverrides';
import {
  SpeechLatencyReport,
  TTS_CACHE_NAME,
  audioMemoryCache,
  decodedAudioBufferCache,
  getMemoryCacheSync,
  getTtsStreamUrl,
  getTtsCacheKey,
  getLocalCacheOnly,
  setLastSpeechLatencyReport,
  logLatencyBreakdown,
  cachePiperAudio,
} from './audioCache';
import {
  PERSONA_ACOUSTIC_PROFILES,
} from './voiceCatalog';
import {
  isAudioPayload,
  isAudioMp3,
  ensureWavHeader,
  decodePcmWavSync,
  synthesizeOfflineSentence,
} from './audioWavEngine';
import {
  stopBrowserSpeech,
  speakWithBrowserSpeechSynthesis,
} from './browserSpeech';
import {
  cancelBackgroundPrewarming,
} from './audioPreload';

// Native Web Speech API integration: window.speechSynthesis & SpeechSynthesisUtterance

// Re-export everything from submodules for seamless backward compatibility
export * from './context';
export * from './speechFormatter';
export * from './audioCache';
export * from './voiceCatalog';
export * from './audioWavEngine';
export * from './audioPreload';
export * from './browserSpeech';

let activeAudioElement: HTMLAudioElement | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
let activeSentenceSourceNodes: AudioBufferSourceNode[] = [];
const speechListeners: Set<(isSpeaking: boolean, text: string | null) => void> = new Set();
const preparingListeners: Set<(isPreparing: boolean, text: string | null) => void> = new Set();

// High-speed static AAC audio cache (< 20ms playback for core board communication)
const staticAudioArrayBufferCache = new Map<string, ArrayBuffer>();
const staticAudioFailedUrls = new Set<string>();

let latestSpeechRequestId = 0;

export function subscribeToSpeechState(listener: (isSpeaking: boolean, text: string | null) => void): () => void {
  speechListeners.add(listener);
  return () => {
    speechListeners.delete(listener);
  };
}

export function subscribeToSpeechPreparing(listener: (isPreparing: boolean, text: string | null) => void): () => void {
  preparingListeners.add(listener);
  return () => {
    preparingListeners.delete(listener);
  };
}

function notifySpeechState(isSpeaking: boolean, text: string | null): void {
  speechListeners.forEach((listener) => {
    try {
      listener(isSpeaking, text);
    } catch (e) {
      console.error(e);
    }
  });
}

function notifySpeechPreparing(isPreparing: boolean, text: string | null): void {
  preparingListeners.forEach((listener) => {
    try {
      listener(isPreparing, text);
    } catch (e) {
      console.error(e);
    }
  });
}

/**
 * Stop active hardware audio outputs (Web Audio node, HTML5 Audio, Web Speech API)
 * without incrementing the global speech request ID. Used internally so starting a new
 * utterance terminates any prior sound without cancelling itself.
 */
function stopAudioHardware(): void {
  if (activeSentenceSourceNodes.length > 0) {
    activeSentenceSourceNodes.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch (e) {}
    });
    activeSentenceSourceNodes = [];
  }
  if (activeSourceNode) {
    try {
      activeSourceNode.stop();
      activeSourceNode.disconnect();
    } catch (e) {}
    activeSourceNode = null;
  }
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
      activeAudioElement.src = '';
      activeAudioElement.load();
    } catch (e) {}
    activeAudioElement = null;
  }
  stopBrowserSpeech();
  notifySpeechState(false, null);
}

/**
 * Stop any current vocalization immediately and invalidate all pending speech requests
 */
export function stopSpeaking(): void {
  latestSpeechRequestId++;
  notifySpeechPreparing(false, null);
  stopAudioHardware();
}

if (typeof window !== 'undefined') {
  (window as any).__beeyouSpeakText = speakText;
  (window as any).__beeyouStopSpeaking = stopSpeaking;
}

/**
 * Main vocalization function:
 * 1. Executes instantaneous, zero-latency on-device SpeechSynthesis for reliable Android & offline speech.
 * 2. If memory-cached audio exists from previous server synthesis, plays it immediately.
 * 3. Never blocks user-gesture activation behind failing network calls.
 */
export async function speakText(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    voiceURI?: string;
    voicePersona?: string;
    lang?: string;
    preferOfflineOnly?: boolean;
    force?: boolean;
    previewAudio?: boolean;
    sentenceWords?: string[];
    gestureTime?: number;
  }
): Promise<void> {
  const tHandlerStart = performance.now();
  const tapToHandlerMs = options?.gestureTime ? Math.max(0, Math.round(tHandlerStart - options.gestureTime)) : 0;
  const rawFormatted = formatForNaturalSpeech(text);
  if (!rawFormatted) return;
  const formattedText = applyPronunciationOverrides(rawFormatted);

  // Immediately cancel any prior in-flight speech to prevent double/overlapping vocalization on rapid clicks
  stopSpeaking();
  const speechId = latestSpeechRequestId;

  // CRITICAL FOR IOS SAFARI & CAPACITOR:
  // Synchronously initialize, resume, and unlock Web Audio context during the active user gesture.
  // This unlocks the audio hardware pipeline before any async operations occur.
  const ctx = getAudioContext();
  if (ctx) {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    unlockAudioHardwareNode(ctx);
  }

  const rawPersona = options?.voicePersona || 'system';
  const personaObj = getVoicePersonaById(rawPersona);
  let selectedPersonaId = personaObj.id;

  // Dynamically resolve active application language from options, dedicated persona, or global translation state
  const personaLang = personaObj.language && personaObj.language !== 'all' ? personaObj.language : undefined;
  const activeAppLang = (options?.lang && options.lang !== 'en')
    ? options.lang
    : (options?.lang || (personaLang && personaLang !== 'en' ? personaLang : getLanguage()) || 'en');
  const lang = (activeAppLang || 'en').toLowerCase();
  const normalizedLang = 
    (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' :
    (lang === 'zh' || lang.startsWith('zh')) ? 'zh' :
    lang.substring(0, 2);

  // Acoustic Calibration & Rate Calculation:
  const userBasePitch = options?.pitch ?? 1.0;
  const userBaseRate = options?.rate ?? 1.0;
  const profile = PERSONA_ACOUSTIC_PROFILES[selectedPersonaId] || { pitch: 1.0, rate: 1.0 };

  const calibratedPitch = Math.max(0.5, Math.min(1.85, userBasePitch * profile.pitch));
  const calibratedRate = Math.max(0.55, Math.min(1.6, userBaseRate * profile.rate));

  const tVoiceResolved = performance.now();
  const voiceResolutionMs = Math.round(tVoiceResolved - tHandlerStart);

  const recordReport = (
    engine: SpeechLatencyReport['engine'],
    isCached: boolean,
    piperInitMs: number,
    phonemizeMs: number,
    onnxInferenceMs: number,
    audioDecodeMs: number,
    playbackSchedulingMs: number
  ) => {
    const totalToAudibleMs = options?.gestureTime
      ? Math.max(0, Math.round(performance.now() - options.gestureTime))
      : Math.max(0, Math.round(performance.now() - tHandlerStart));

    const report: SpeechLatencyReport = {
      text: formattedText,
      voicePersona: selectedPersonaId,
      engine,
      isCached,
      tapToHandlerMs,
      voiceResolutionMs,
      piperInitMs,
      phonemizeMs,
      onnxInferenceMs,
      audioDecodeMs,
      playbackSchedulingMs,
      totalToAudibleMs,
      timestamp: Date.now(),
    };
    setLastSpeechLatencyReport(report);
    logLatencyBreakdown(report);
  };

  // 1. Audition / Voice Studio Preview Vocalization
  if (options?.previewAudio) {
    // 1a. Priority for System Persona: Instant Synchronous Native SpeechSynthesis
    if (selectedPersonaId === 'system') {
      let sysReported = false;
      const reportSys = () => {
        if (sysReported) return;
        sysReported = true;
        recordReport('system_speech', false, 0, 0, 0, 0, 0);
      };
      const systemSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
        ...options,
        lang: normalizedLang,
        voicePersona: 'system',
        pitch: calibratedPitch,
        rate: calibratedRate,
        force: true,
        onAudibleStart: reportSys,
      }, notifySpeechState);
      if (systemSuccess || speechId !== latestSpeechRequestId) {
        reportSys();
        return;
      }
      // If native Web Speech is unavailable or fails on this device, seamlessly fall back to default neural voice
      selectedPersonaId = getDefaultVoicePersonaForLanguage(normalizedLang) || 'amy';
    }

    // 1b. Fast instant preview for neural personas using pre-rendered local audio
    if (selectedPersonaId !== 'system') {
      const previewCandidateUrls = [
        `/assets/audio/previews/${selectedPersonaId}.mp3`,
        `/assets/audio/previews/${selectedPersonaId}.wav`,
      ];
      for (const previewUrl of previewCandidateUrls) {
        try {
          const res = await fetch(previewUrl);
          const ct = res.headers.get('content-type') || '';
          if (res.ok && !ct.includes('text/html') && !ct.includes('application/json')) {
            const buf = await res.arrayBuffer();
            if (isAudioPayload(buf)) {
              const previewKey = `preview_${selectedPersonaId}`;
              const played = await playAudioUrl(buf, formattedText, calibratedRate, speechId, undefined, previewKey, (t) => {
                recordReport('core_audio', true, 0, 0, 0, t.audioDecodeMs, t.playbackSchedulingMs);
              });
              if (played || speechId !== latestSpeechRequestId) return;
            }
          }
        } catch {}
      }
    }

    // 1c. On-device Piper neural preview for premium neural personas
    const piperVoiceId = resolvePiperVoiceId(selectedPersonaId, normalizedLang);
    if (piperVoiceId) {
      try {
        const piperBuf = await synthesizeWithPiper(formattedText, selectedPersonaId, normalizedLang, {
          timeoutMs: 1500,
          isCancelled: () => speechId !== latestSpeechRequestId,
        });
        if (speechId !== latestSpeechRequestId) return;
        if (piperBuf && isAudioPayload(piperBuf)) {
          const previewKey = `preview_piper_${selectedPersonaId}_${normalizedLang}`;
          const { onnxInferenceMs, phonemizeMs } = getLastPiperTimings();
          const played = await playAudioUrl(piperBuf, formattedText, calibratedRate, speechId, undefined, previewKey, (t) => {
            recordReport('piper', false, 0, phonemizeMs, onnxInferenceMs, t.audioDecodeMs, t.playbackSchedulingMs);
          });
          if (played || speechId !== latestSpeechRequestId) return;
        }
      } catch (piperErr) {
        console.warn('[AAC Speech] Preview Piper synthesis notice:', piperErr);
      }
    }

    let previewSysReported = false;
    const reportPreviewSys = () => {
      if (previewSysReported) return;
      previewSysReported = true;
      recordReport('system_speech', false, 0, 0, 0, 0, 0);
    };
    const previewSysSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
      ...options,
      lang: normalizedLang,
      voicePersona: selectedPersonaId,
      pitch: calibratedPitch,
      rate: calibratedRate,
      force: true,
      onAudibleStart: reportPreviewSys,
    }, notifySpeechState);
    if (previewSysSuccess || speechId !== latestSpeechRequestId) {
      reportPreviewSys();
      return;
    }

    if (speechId === latestSpeechRequestId) {
      playChime('speak');
    }
    return;
  }

  cancelBackgroundPrewarming(formattedText);

  // Helper for instant pre-rendered AAC neural audio (< 20ms WebAudio playback, zero 63MB download)
  const tryPlayPreRendered = async (persona: string): Promise<boolean> => {
    const rawSlug = formattedText.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
    if (!rawSlug) return false;

    const candidateSlugs = [rawSlug];
    const aliases: Record<string, string[]> = {
      eye: ['i'],
      i: ['eye'],
      helpme: ['help'],
      help: ['helpme'],
      waitplease: ['wait'],
      wait: ['waitplease'],
      ineedabreak: ['break'],
      break: ['ineedabreak'],
      whatsnext: ['whatnext'],
      whatisnext: ['whatnext'],
      whatnext: ['whatsnext'],
      pleasehelpme: ['help', 'helpme'],
      ineedhelp: ['help', 'helpme'],
      alldone: ['allfinished', 'done', 'finished'],
      allfinished: ['alldone'],
      done: ['alldone'],
      finished: ['alldone'],
      dont: ['donot'],
      donot: ['dont'],
      comforthug: ['hug'],
      hug: ['comforthug'],
      quiettimeplease: ['quiettime'],
      quiettime: ['quiettimeplease'],
      readastory: ['story'],
      story: ['readastory'],
      goodmorning: ['morning'],
      goodnight: ['night'],
      ifeelsleepy: ['tired', 'sleepy'],
      sleepy: ['ifeelsleepy', 'tired'],
      tired: ['ifeelsleepy'],
      iwantadrink: ['drink', 'water'],
      iwantfood: ['food', 'eat'],
      iwantdinner: ['food', 'eat'],
      iwantthis: ['want'],
      iwanttoplay: ['play'],
      pleasestop: ['stop'],
      yesthankyou: ['thankyou', 'yes'],
      thankyou: ['yesthankyou', 'thanks'],
      thanks: ['thankyou'],
      water: ['drink'],
      drink: ['water'],
      food: ['eat'],
      eat: ['food'],
    };

    if (aliases[rawSlug]) {
      for (const alias of aliases[rawSlug]) {
        if (!candidateSlugs.includes(alias)) {
          candidateSlugs.push(alias);
        }
      }
    }

    const voice = (persona === 'system' || !persona)
      ? (getDefaultVoicePersonaForLanguage(normalizedLang) || 'danny')
      : persona;

    const isFrench = normalizedLang.startsWith('fr') || ['upmc', 'siwis', 'tom', 'gilles'].includes(voice);
    for (const slug of candidateSlugs) {
      const candidateUrls = [
        `/assets/audio/aac/${voice}/${slug}.mp3`,
      ];
      if (isFrench && voice !== 'upmc') {
        candidateUrls.push(`/assets/audio/aac/upmc/${slug}.mp3`);
      } else if (!isFrench && voice !== 'danny') {
        candidateUrls.push(`/assets/audio/aac/danny/${slug}.mp3`);
      }

      for (const audioUrl of candidateUrls) {
        if (staticAudioFailedUrls.has(audioUrl)) {
          continue;
        }

        try {
          let buf: ArrayBuffer | undefined = staticAudioArrayBufferCache.get(audioUrl);
          if (!buf) {
            const res = await fetch(audioUrl);
            const ct = res.headers.get('content-type') || '';
            if (!res.ok || ct.includes('text/html') || ct.includes('application/json')) {
              staticAudioFailedUrls.add(audioUrl);
              continue;
            }
            buf = await res.arrayBuffer();
            if (!isAudioPayload(buf)) {
              staticAudioFailedUrls.add(audioUrl);
              continue;
            }
            if (staticAudioArrayBufferCache.size >= 150) {
              const oldestKey = staticAudioArrayBufferCache.keys().next().value;
              if (oldestKey) staticAudioArrayBufferCache.delete(oldestKey);
            }
            staticAudioArrayBufferCache.set(audioUrl, buf);
          }

          console.log(`[AAC Speech] Playing pre-rendered neural AAC audio: ${audioUrl} (${buf.byteLength} bytes)`);
          const played = await playAudioUrl(
            buf,
            formattedText,
            calibratedRate,
            speechId,
            undefined,
            `core_aac_${voice}_${slug}`,
            (t) => {
              recordReport('core_audio', true, 0, 0, 0, t.audioDecodeMs, t.playbackSchedulingMs);
            }
          );
          if (played || speechId !== latestSpeechRequestId) {
            return true;
          }
        } catch {}
      }
    }
    return false;
  };

  // 1c. INSTANT PRE-RENDERED STATIC AAC AUDIO (< 20ms WebAudio playback, zero 63MB download)
  // Whenever any tile is tapped, check local static audio directory first (/assets/audio/aac/${persona}/${slug}.mp3).
  // Plays immediately through high-speed WebAudio without downloading the 63MB model or initializing WebAssembly.
  const targetAudioPersona = (selectedPersonaId === 'system' || !selectedPersonaId)
    ? (getDefaultVoicePersonaForLanguage(normalizedLang) || 'danny')
    : selectedPersonaId;
  const playedPreRendered = await tryPlayPreRendered(targetAudioPersona);
  if (playedPreRendered || speechId !== latestSpeechRequestId) {
    return;
  }

  // Helper for sequential sentence word vocalization in the selected persona (< 30ms WebAudio scheduling)
  const tryPlaySentenceWords = async (persona: string): Promise<boolean> => {
    // Collect words from options.sentenceWords or by parsing formattedText
    const rawWords = (options?.sentenceWords && options.sentenceWords.length > 0)
      ? options.sentenceWords
      : formattedText
          .replace(/[.,/#!$%^&*;:{}=\-_`~()?]/g, ' ')
          .trim()
          .split(/\s+/)
          .filter(Boolean);

    if (rawWords.length <= 1) {
      return false;
    }

    const voice = (persona === 'system' || !persona)
      ? (getDefaultVoicePersonaForLanguage(normalizedLang) || 'danny')
      : persona;

    const wordAliases: Record<string, string[]> = {
      // English
      eye: ['i'],
      i: ['eye'],
      helpme: ['help'],
      help: ['helpme'],
      waitplease: ['wait'],
      wait: ['waitplease'],
      break: ['ineedabreak'],
      alldone: ['done', 'finished', 'allfinished'],
      done: ['alldone'],
      dont: ['donot', 'don'],
      donot: ['dont'],
      don: ['dont', 'donot'],
      story: ['readastory'],
      morning: ['goodmorning'],
      night: ['goodnight'],
      water: ['drink'],
      food: ['eat'],
      drink: ['water', 'drinks'],
      drinks: ['drink', 'water'],
      eat: ['food', 'eating'],
      places: ['gosomewhere'],
      people: ['we', 'they'],
      feelings: ['feel'],
      sensory: ['quiettime', 'break'],
      clothes: ['want'],
      school: ['gosomewhere'],
      // French aliases
      je: ['moi'],
      moi: ['je'],
      eau: ['boire', 'deleau', 'bois'],
      deleau: ['eau', 'boire'],
      boire: ['eau', 'bois'],
      bois: ['boire', 'eau'],
      veux: ['vouloir'],
      vouloir: ['veux'],
      manger: ['mange', 'nourriture'],
      mange: ['manger', 'nourriture'],
      nourriture: ['manger', 'mange'],
      aide: ['aider'],
      aider: ['aide'],
      arrete: ['arreter', 'stop'],
      arreter: ['arrete', 'stop'],
      stop: ['arrete', 'arreter'],
      fini: ['termine', 'toutestfait'],
      termine: ['fini', 'toutestfait'],
      toutestfait: ['fini', 'termine'],
      pause: ['casser'],
      casser: ['pause'],
      encore: ['plus'],
      plus: ['encore'],
      silteplait: ['merci'],
      merci: ['silteplait'],
      bien: ['bon'],
      bon: ['bien'],
      bonjour: ['bonsoir'],
      bonsoir: ['bonjour'],
      oui: ['ouimerci'],
      ouimerci: ['oui'],
      non: ['nonmerci'],
      nonmerci: ['non'],
    };

    const loadSingleWordBuffer = async (word: string): Promise<AudioBuffer | null> => {
      const rawSlug = word.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
      if (!rawSlug) return null;

      const candidateSlugs = [rawSlug];
      // Inflection fallbacks (e.g. wants -> want, going -> go, looked -> look)
      if (rawSlug.endsWith('s') && rawSlug.length > 3) {
        const singular = rawSlug.slice(0, -1);
        if (!candidateSlugs.includes(singular)) candidateSlugs.push(singular);
      }
      if (rawSlug.endsWith('es') && rawSlug.length > 4) {
        const base = rawSlug.slice(0, -2);
        if (!candidateSlugs.includes(base)) candidateSlugs.push(base);
      }
      if (rawSlug.endsWith('ing') && rawSlug.length > 5) {
        const base = rawSlug.slice(0, -3);
        if (!candidateSlugs.includes(base)) candidateSlugs.push(base);
      }
      if (rawSlug.endsWith('ed') && rawSlug.length > 4) {
        const base1 = rawSlug.slice(0, -1);
        const base2 = rawSlug.slice(0, -2);
        if (!candidateSlugs.includes(base1)) candidateSlugs.push(base1);
        if (!candidateSlugs.includes(base2)) candidateSlugs.push(base2);
      }

      if (wordAliases[rawSlug]) {
        for (const al of wordAliases[rawSlug]) {
          if (!candidateSlugs.includes(al)) candidateSlugs.push(al);
        }
      }

      const isFrench = normalizedLang.startsWith('fr') || ['upmc', 'siwis', 'tom', 'gilles'].includes(voice);
      for (const slug of candidateSlugs) {
        const candidateUrls = [`/assets/audio/aac/${voice}/${slug}.mp3`];
        if (isFrench && voice !== 'upmc') {
          candidateUrls.push(`/assets/audio/aac/upmc/${slug}.mp3`);
        } else if (!isFrench && voice !== 'danny') {
          candidateUrls.push(`/assets/audio/aac/danny/${slug}.mp3`);
        }

        for (const audioUrl of candidateUrls) {
          if (staticAudioFailedUrls.has(audioUrl)) continue;
          try {
            let buf = staticAudioArrayBufferCache.get(audioUrl);
            if (!buf) {
              const res = await fetch(audioUrl);
              const ct = res.headers.get('content-type') || '';
              if (!res.ok || ct.includes('text/html') || ct.includes('application/json')) {
                staticAudioFailedUrls.add(audioUrl);
                continue;
              }
              buf = await res.arrayBuffer();
              if (!isAudioPayload(buf)) {
                staticAudioFailedUrls.add(audioUrl);
                continue;
              }
              if (staticAudioArrayBufferCache.size >= 250) {
                const oldest = staticAudioArrayBufferCache.keys().next().value;
                if (oldest) staticAudioArrayBufferCache.delete(oldest);
              }
              staticAudioArrayBufferCache.set(audioUrl, buf);
            }

            const ctx = getAudioContext();
            if (ctx && buf) {
              return await ctx.decodeAudioData(buf.slice(0));
            }
          } catch {}
        }
      }
      return null;
    };

    // Load buffers for all words in the sentence
    const wordBuffers: AudioBuffer[] = [];
    for (const w of rawWords) {
      if (speechId !== latestSpeechRequestId) return false;
      const b = await loadSingleWordBuffer(w);
      if (b) {
        wordBuffers.push(b);
      }
    }

    if (wordBuffers.length === 0 || wordBuffers.length < Math.ceil(rawWords.length * 0.5) || speechId !== latestSpeechRequestId) {
      return false;
    }

    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }

    notifySpeechState(true, formattedText);
    const sources: AudioBufferSourceNode[] = [];
    let scheduledTime = ctx.currentTime + 0.02;
    const interWordPauseSec = 0.06;

    for (let i = 0; i < wordBuffers.length; i++) {
      const buffer = wordBuffers[i];
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (calibratedRate !== 1.0) {
        source.playbackRate.value = calibratedRate;
      }
      source.connect(ctx.destination);
      source.start(scheduledTime);
      sources.push(source);

      scheduledTime += (buffer.duration / calibratedRate) + interWordPauseSec;
    }

    activeSentenceSourceNodes = sources;

    const lastSource = sources[sources.length - 1];
    lastSource.onended = () => {
      if (speechId === latestSpeechRequestId) {
        notifySpeechState(false, null);
      }
    };

    recordReport('core_audio', true, 0, 0, 0, 0, 0);
    return true;
  };

  // 1d. SENTENCE PLAYBACK VIA PRE-RENDERED NEURAL PERSONA WORDS
  // When speaking sentences (from AAC sentence bar or multi-word utterances), play the individual
  // words sequentially using the selected persona's neural audio files so it never resorts to the
  // default browser voice!
  if (selectedPersonaId !== 'system') {
    const playedSentence = await tryPlaySentenceWords(targetAudioPersona);
    if (playedSentence || speechId !== latestSpeechRequestId) {
      return;
    }
  }

  // 2. DEFAULT FREE SYSTEM VOICE (Uses device native Web Speech API if supported)
  if (selectedPersonaId === 'system') {
    let sysReported = false;
    const reportSys = () => {
      if (sysReported) return;
      sysReported = true;
      recordReport('system_speech', false, 0, 0, 0, 0, 0);
    };
    const systemSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
      ...options,
      lang: normalizedLang,
      voicePersona: 'system',
      pitch: calibratedPitch,
      rate: calibratedRate,
      force: options?.force,
      onAudibleStart: reportSys,
    }, notifySpeechState);
    if (systemSuccess || speechId !== latestSpeechRequestId) {
      reportSys();
      return;
    }
  }

  // 3. ON-DEVICE NEURAL PERSONAS (Piper on-device neural synthesis)
  const piperVoiceId = resolvePiperVoiceId(selectedPersonaId, normalizedLang);
  const cacheKey = getTtsCacheKey(selectedPersonaId, normalizedLang, formattedText);
  const streamUrl = getTtsStreamUrl(selectedPersonaId, normalizedLang, formattedText);

  // 3a. Instant Synchronous L1 RAM Cache Lookup (0ms playback without async microtask hop)
  const memCached = getMemoryCacheSync(cacheKey);
  if (memCached && isAudioPayload(memCached.buffer)) {
    console.log(`[AAC Speech] Playing via L1 memory cache (${selectedPersonaId})`);
    const played = await playAudioUrl(memCached.buffer, formattedText, calibratedRate, speechId, undefined, cacheKey, (t) => {
      recordReport('local_cache', true, 0, 0, 0, t.audioDecodeMs, t.playbackSchedulingMs);
    });
    if (played || speechId !== latestSpeechRequestId) return;
  }

  // Check if neural voice model is physically verified in OPFS
  let isTargetNeuralReady = false;
  if (piperVoiceId) {
    isTargetNeuralReady = await isPiperVoiceReady(selectedPersonaId, normalizedLang);
  }

  // If no neural model is stored locally yet, speak using browser speech without blocking or flooding 63MB
  if (!isTargetNeuralReady) {
    let sysReported = false;
    const reportSys = () => {
      if (sysReported) return;
      sysReported = true;
      recordReport('system_speech', false, 0, 0, 0, 0, 0);
    };
    const fallbackSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
      ...options,
      lang: normalizedLang,
      voicePersona: selectedPersonaId,
      pitch: calibratedPitch,
      rate: calibratedRate,
      force: options?.force,
      onAudibleStart: reportSys,
    }, notifySpeechState);
    if (fallbackSuccess || speechId !== latestSpeechRequestId) {
      reportSys();
      return;
    }
  }

  // 3b. Local CacheStorage Lookup (L2 Disk -> promotes to L1 RAM & decodedAudioBufferCache)
  const localCached = await getLocalCacheOnly(streamUrl, cacheKey);
  if (speechId !== latestSpeechRequestId) return;
  if (localCached && isAudioPayload(localCached.buffer)) {
    console.log(`[AAC Speech] Playing via local cache (${selectedPersonaId})`);
    const played = await playAudioUrl(localCached.buffer, formattedText, calibratedRate, speechId, undefined, cacheKey, (t) => {
      recordReport('local_cache', true, 0, 0, 0, t.audioDecodeMs, t.playbackSchedulingMs);
    });
    if (played || speechId !== latestSpeechRequestId) return;
  }

  // 3c. Piper On-Device Neural Synthesis for Selected Voice
  if (piperVoiceId && isTargetNeuralReady) {
    notifySpeechPreparing(true, formattedText);
    try {
      const piperBuf = await synthesizeWithPiper(formattedText, selectedPersonaId, normalizedLang, {
        timeoutMs: 1500,
        isCancelled: () => speechId !== latestSpeechRequestId,
      });
      notifySpeechPreparing(false, null);
      if (speechId !== latestSpeechRequestId) return;
      if (piperBuf && isAudioPayload(piperBuf)) {
        console.log(`[AAC Speech] Playing via Piper neural engine (${selectedPersonaId})`);
        cachePiperAudio(selectedPersonaId, normalizedLang, formattedText, piperBuf);
        const { onnxInferenceMs, phonemizeMs } = getLastPiperTimings();
        const played = await playAudioUrl(piperBuf, formattedText, calibratedRate, speechId, undefined, cacheKey, (t) => {
          recordReport('piper', false, 0, phonemizeMs, onnxInferenceMs, t.audioDecodeMs, t.playbackSchedulingMs);
        });
        if (played || speechId !== latestSpeechRequestId) return;
      }
    } catch (piperErr) {
      notifySpeechPreparing(false, null);
      console.warn('[AAC Speech] Piper synthesis error:', piperErr);
    }
  }

  // 3d. Fallback System Voice:
  // If Piper neural model is still downloading on first click, speak using the closest calibrated
  // system voice on the device until background model download finishes.
  let fallbackSysReported = false;
  const reportFallbackSys = () => {
    if (fallbackSysReported) return;
    fallbackSysReported = true;
    recordReport('system_speech', false, 0, 0, 0, 0, 0);
  };
  const fallbackSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
    ...options,
    lang: normalizedLang,
    voicePersona: selectedPersonaId,
    pitch: calibratedPitch,
    rate: calibratedRate,
    force: options?.force,
    onAudibleStart: reportFallbackSys,
  }, notifySpeechState);
  if (fallbackSuccess || speechId !== latestSpeechRequestId) {
    reportFallbackSys();
    return;
  }

  if (speechId === latestSpeechRequestId) {
    playChime('speak');
  }
}


/**
 * Audio playback engine with dual-tier support:
 * Tier 1: Web Audio API (AudioContext) — Primary for iOS/Android mobile browsers & Capacitor.
 * Tier 2: HTML5 Audio Element — Fallback if Web Audio context decoding fails.
 */
export async function playAudioUrl(
  srcOrBuffer: string | ArrayBuffer,
  originalText: string = '',
  rate?: number,
  speechId?: number,
  fallbackBlobUrl?: string,
  cacheKey?: string,
  onAudibleStart?: (timing: { audioDecodeMs: number; playbackSchedulingMs: number }) => void
): Promise<boolean> {
  enableSilentModePlayback();
  stopAudioHardware();

  const targetRate = Math.max(0.65, Math.min(1.6, rate ?? 1.0));
  let arrayBuffer: ArrayBuffer | null = null;
  const sourceUrl = typeof srcOrBuffer === 'string' ? srcOrBuffer : (fallbackBlobUrl || '');

  if (srcOrBuffer instanceof ArrayBuffer) {
    arrayBuffer = srcOrBuffer;
  }

  // 1. Tier 1: Web Audio API Engine
  const ctx = getAudioContext();
  if (ctx) {
    try {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      if (!arrayBuffer && typeof srcOrBuffer === 'string') {
        const response = await fetch(srcOrBuffer);
        if (!response.ok) {
          throw new Error(`Audio fetch HTTP ${response.status}`);
        }
        arrayBuffer = await response.arrayBuffer();
      }

      // Check if a newer speech request arrived while fetching audio data
      if (speechId !== undefined && speechId !== latestSpeechRequestId) {
        return true;
      }

      if (arrayBuffer) {
        let audioBuffer: AudioBuffer | null = null;
        let decodeDurationMs = 0;

        if (cacheKey && decodedAudioBufferCache.has(cacheKey)) {
          audioBuffer = decodedAudioBufferCache.get(cacheKey)!;
          decodeDurationMs = 0;
        } else {
          const verifiedBuffer = ensureWavHeader(arrayBuffer, 24000);
          if (!verifiedBuffer) {
            console.warn('[AAC Speech] Non-audio payload rejected from Web Audio decode.');
            return false;
          }

          const tDecode0 = performance.now();
          // Try synchronous 0ms PCM WAV decoding first (avoids async decodeAudioData thread hop)
          audioBuffer = decodePcmWavSync(ctx, verifiedBuffer);
          if (!audioBuffer) {
            audioBuffer = await new Promise<AudioBuffer>((resolve, reject) => {
              ctx.decodeAudioData(verifiedBuffer.slice(0), resolve, reject);
            });
          }
          decodeDurationMs = Math.round(performance.now() - tDecode0);

          if (cacheKey && audioBuffer) {
            if (decodedAudioBufferCache.size >= 300) {
              const oldest = decodedAudioBufferCache.keys().next().value;
              if (oldest) decodedAudioBufferCache.delete(oldest);
            }
            decodedAudioBufferCache.set(cacheKey, audioBuffer);
          }
        }

        if (speechId !== undefined && speechId !== latestSpeechRequestId) {
          return true;
        }

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.playbackRate.value = targetRate;

        const gainNode = ctx.createGain();
        gainNode.gain.value = 1.0;
        source.connect(gainNode);
        gainNode.connect(ctx.destination);

        activeSourceNode = source;
        notifySpeechState(true, originalText);

        return await new Promise<boolean>((resolve) => {
          let finished = false;
          const finish = (result: boolean) => {
            if (finished) return;
            finished = true;
            if (activeSourceNode === source) {
              activeSourceNode = null;
            }
            notifySpeechState(false, null);
            resolve(result);
          };

          source.onended = () => {
            finish(true);
          };

          const durationMs = Math.ceil((audioBuffer.duration / Math.max(0.1, targetRate)) * 1000) + 350;
          const safetyTimer = setTimeout(() => {
            finish(true);
          }, durationMs);

          try {
            const tSched0 = performance.now();
            source.start(0);
            const schedMs = Math.round(performance.now() - tSched0);
            onAudibleStart?.({ audioDecodeMs: decodeDurationMs, playbackSchedulingMs: schedMs });
          } catch (startErr) {
            console.warn('[AAC Speech] WebAudio source.start error:', startErr);
            clearTimeout(safetyTimer);
            finish(false);
          }
        });
      }
    } catch (webAudioErr) {
      console.warn('[AAC Speech] Web Audio decode failed, falling back to HTML5 audio element:', webAudioErr);
    }
  }

  // 2. Tier 2: HTML5 Audio Element Fallback
  return new Promise((resolve) => {
    try {
      stopAudioHardware();
      const audio = new Audio();
      audio.preload = 'auto';
      (audio as any).playsInline = true;
      (audio as any).webkitPlaysInline = true;

      let blobUrlToRevoke: string | null = null;
      if (arrayBuffer) {
        const verifiedBuffer = ensureWavHeader(arrayBuffer, 24000);
        if (!verifiedBuffer) {
          notifySpeechState(false, null);
          resolve(false);
          return;
        }
        const isMp3 = isAudioMp3(verifiedBuffer);
        const view = new DataView(verifiedBuffer);
        const isWebm = verifiedBuffer.byteLength >= 4 && view.getUint32(0, false) === 0x1A45DFA3;
        const isMp4 = verifiedBuffer.byteLength >= 8 && view.getUint32(4, false) === 0x66747970;
        const mimeType = isMp3 ? 'audio/mpeg' : isWebm ? 'audio/webm' : isMp4 ? 'audio/mp4' : 'audio/wav';
        const blob = new Blob([verifiedBuffer], { type: mimeType });
        blobUrlToRevoke = URL.createObjectURL(blob);
        audio.src = blobUrlToRevoke;
      } else if (sourceUrl) {
        audio.src = sourceUrl;
      } else {
        notifySpeechState(false, null);
        resolve(false);
        return;
      }

      activeAudioElement = audio;
      notifySpeechState(true, originalText);

      try {
        audio.playbackRate = targetRate;
        audio.defaultPlaybackRate = targetRate;
      } catch (e) {}

      const cleanupAudio = () => {
        try {
          audio.onplay = null;
          audio.onended = null;
          audio.onerror = null;
          audio.src = '';
          audio.load();
        } catch (e) {}
        if (blobUrlToRevoke) {
          try { URL.revokeObjectURL(blobUrlToRevoke); } catch (e) {}
          blobUrlToRevoke = null;
        }
        if (activeAudioElement === audio) {
          activeAudioElement = null;
        }
      };

      audio.onplay = () => {
        try {
          audio.playbackRate = targetRate;
        } catch (e) {}
      };

      audio.onended = () => {
        cleanupAudio();
        notifySpeechState(false, null);
        resolve(true);
      };

      audio.onerror = (err) => {
        console.warn('[Audio] playAudioUrl error:', err, audio.error);
        cleanupAudio();
        notifySpeechState(false, null);
        resolve(false);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          cleanupAudio();
          notifySpeechState(false, null);
          if (err?.name === 'AbortError' || (speechId !== undefined && speechId !== latestSpeechRequestId)) {
            resolve(true);
            return;
          }
          console.warn('[Audio] playAudioUrl rejected:', err);
          resolve(false);
        });
      }
    } catch (e) {
      console.warn('[Audio] playAudioUrl exception:', e);
      activeAudioElement = null;
      notifySpeechState(false, null);
      resolve(false);
    }
  });
}

if (typeof window !== 'undefined') {
  (window as any).__beeyouSpeakText = speakText;
  (window as any).__beeyouPreloadPiperVoice = preloadPiperVoice;
  (window as any).__beeyouIsPiperReady = isPiperVoiceReady;
}
