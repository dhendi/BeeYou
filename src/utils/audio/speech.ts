import { playChime } from './chimes';
import { getAudioContext, enableSilentModePlayback, unlockAudioHardwareNode } from './context';
import { getVoicePersonaById, getDefaultVoicePersonaForLanguage } from '../../data/voicePersonasData';
import { getLanguage } from '../../services/translator';
import {
  synthesizeWithPiper,
  resolvePiperVoiceId,
  isPiperVoiceReadySync,
  preloadPiperVoice,
  getLastPiperTimings,
} from '../../services/piperTtsService';

// Audio submodules
import { formatForNaturalSpeech } from './speechFormatter';
import {
  SpeechLatencyReport,
  TTS_CACHE_NAME,
  audioMemoryCache,
  decodedAudioBufferCache,
  getTtsStreamUrl,
  getTtsCacheKey,
  getLocalCacheOnly,
  setLastSpeechLatencyReport,
  logLatencyBreakdown,
} from './audioCache';
import {
  PERSONA_ACOUSTIC_PROFILES,
  isDeviceEntitledToPremiumVoices,
} from './voiceCatalog';
import {
  isAudioPayload,
  isAudioMp3,
  ensureWavHeader,
  synthesizeOfflineSentence,
} from './audioWavEngine';
import {
  stopBrowserSpeech,
  speakWithBrowserSpeechSynthesis,
} from './browserSpeech';

// Native Web Speech API integration: window.speechSynthesis & SpeechSynthesisUtterance

// Re-export everything from submodules for seamless backward compatibility
export * from './speechFormatter';
export * from './audioCache';
export * from './voiceCatalog';
export * from './audioWavEngine';
export * from './audioPreload';
export * from './browserSpeech';

let activeAudioElement: HTMLAudioElement | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
const speechListeners: Set<(isSpeaking: boolean, text: string | null) => void> = new Set();
const preparingListeners: Set<(isPreparing: boolean, text: string | null) => void> = new Set();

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
  const formattedText = formatForNaturalSpeech(text);
  if (!formattedText) return;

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

  // Basic tier safeguard: For basic users, only the default voice ('system') is available to use for speech vocalization
  if (!options?.previewAudio && selectedPersonaId !== 'system' && !isDeviceEntitledToPremiumVoices()) {
    selectedPersonaId = 'system';
  }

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

  const voiceToStream = selectedPersonaId === 'system' ? getDefaultVoicePersonaForLanguage(normalizedLang) : selectedPersonaId;
  const isConstructedSentence = Boolean(
    options?.sentenceWords && options.sentenceWords.length > 1
  );
  const isMultiWord = Boolean(
    isConstructedSentence || formattedText.trim().split(/\s+/).length > 1
  );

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

    // 1c. On-device Piper neural preview
    const effectivePreviewPersona = (selectedPersonaId === 'system' || !selectedPersonaId) ? voiceToStream : selectedPersonaId;
    const piperVoiceId = resolvePiperVoiceId(effectivePreviewPersona, normalizedLang);
    if (piperVoiceId) {
      try {
        const piperBuf = await synthesizeWithPiper(formattedText, effectivePreviewPersona, normalizedLang, {
          timeoutMs: 3500,
          isCancelled: () => speechId !== latestSpeechRequestId,
        });
        if (speechId !== latestSpeechRequestId) return;
        if (piperBuf && isAudioPayload(piperBuf)) {
          const previewKey = `preview_piper_${effectivePreviewPersona}_${normalizedLang}`;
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

    // 1d. Native Browser Speech Synthesis Fallback
    if (speechId !== latestSpeechRequestId) return;
    if (selectedPersonaId !== 'system') {
      const browserSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
        ...options,
        voicePersona: selectedPersonaId,
        pitch: calibratedPitch,
        rate: calibratedRate,
        force: options?.force,
      }, notifySpeechState);
      if (browserSuccess || speechId !== latestSpeechRequestId) return;
    }

    // 1d. Sensory chime fallback if audio generation failed completely
    if (speechId === latestSpeechRequestId) {
      playChime('speak');
    }
    return;
  }

  const cacheKey = getTtsCacheKey(voiceToStream, normalizedLang, formattedText);
  const streamUrl = getTtsStreamUrl(voiceToStream, normalizedLang, formattedText);

  // 2. Direct Whole-Sentence Native Vocalization for Multi-Word Sentences
  if (isMultiWord) {
    // 2a. Priority for System Persona: Direct Synchronous Native Browser SpeechSynthesis
    if (selectedPersonaId === 'system') {
      let sysReported = false;
      const reportSys = () => {
        if (sysReported) return;
        sysReported = true;
        recordReport('system_speech', false, 0, 0, 0, 0, 0);
      };
      const systemSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
        ...options,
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

    // 2b. Fast Local Cache Lookup (L1 RAM + L2 CacheStorage) for neural personas
    const localCached = await getLocalCacheOnly(streamUrl, cacheKey);
    if (speechId !== latestSpeechRequestId) return;
    if (localCached && isAudioPayload(localCached.buffer)) {
      console.log(`[AAC Speech] Playing multi-word sentence via local cache (${selectedPersonaId})`);
      const played = await playAudioUrl(localCached.buffer, formattedText, calibratedRate, speechId, undefined, cacheKey, (t) => {
        recordReport('local_cache', true, 0, 0, 0, t.audioDecodeMs, t.playbackSchedulingMs);
      });
      if (played || speechId !== latestSpeechRequestId) return;
    }

    // Priority 1: Piper On-Device Neural Synthesis
    const effectivePersona = (selectedPersonaId === 'system' || !selectedPersonaId) ? voiceToStream : selectedPersonaId;
    const piperVoiceId = resolvePiperVoiceId(effectivePersona, normalizedLang);
    const piperReady = piperVoiceId ? isPiperVoiceReadySync(effectivePersona, normalizedLang) : false;
    if (piperReady || (selectedPersonaId === 'system' && piperVoiceId)) {
      notifySpeechPreparing(true, formattedText);
      try {
        const piperBuf = await synthesizeWithPiper(formattedText, effectivePersona, normalizedLang, {
          timeoutMs: 4500,
          isCancelled: () => speechId !== latestSpeechRequestId,
        });
        notifySpeechPreparing(false, null);
        if (speechId !== latestSpeechRequestId) return;
        if (piperBuf && isAudioPayload(piperBuf)) {
          console.log(`[AAC Speech] Playing multi-word sentence via Piper on-device neural engine (${effectivePersona})`);
          const blob = new Blob([piperBuf], { type: 'audio/wav' });
          const blobUrl = URL.createObjectURL(blob);
          audioMemoryCache.set(cacheKey, { blobUrl, buffer: piperBuf });
          if (typeof window !== 'undefined' && 'caches' in window) {
            const fullUrl = new URL(streamUrl, window.location.origin).href;
            const resToCache = new Response(piperBuf.slice(0), {
              headers: {
                'content-type': 'audio/wav',
                'cache-control': 'public, max-age=31536000, immutable',
              },
            });
            caches.open(TTS_CACHE_NAME).then((c) => c.put(fullUrl, resToCache)).catch(() => {});
          }

          const { onnxInferenceMs, phonemizeMs } = getLastPiperTimings();
          const played = await playAudioUrl(piperBuf, formattedText, calibratedRate, speechId, undefined, cacheKey, (t) => {
            recordReport('piper', false, 0, phonemizeMs, onnxInferenceMs, t.audioDecodeMs, t.playbackSchedulingMs);
          });
          if (played || speechId !== latestSpeechRequestId) return;
        }
      } catch (piperErr) {
        notifySpeechPreparing(false, null);
        console.warn('[AAC Speech] Piper sentence synthesis error:', piperErr);
      }
    } else if (piperVoiceId) {
      preloadPiperVoice(effectivePersona, normalizedLang).catch(() => {});
    }

    // Priority 2: Instant Device Speech Synthesis Fallback (for non-system personas where browser speech has not run yet)
    if (speechId !== latestSpeechRequestId) return;
    if (selectedPersonaId !== 'system') {
      console.log(`[AAC Speech] Multi-word sentence falling back to system speech synthesis (${selectedPersonaId})`);
      let systemReported = false;
      const reportSystemAudible = () => {
        if (systemReported) return;
        systemReported = true;
        recordReport('system_speech', false, 0, 0, 0, 0, 0);
      };
      const systemSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
        ...options,
        voicePersona: selectedPersonaId,
        pitch: calibratedPitch,
        rate: calibratedRate,
        force: options?.force,
        onAudibleStart: reportSystemAudible,
      }, notifySpeechState);
      if (systemSuccess || speechId !== latestSpeechRequestId) {
        reportSystemAudible();
        return;
      }
    }

    // Priority 3: Offline pre-recorded word stitching emergency fallback
    console.log(`[AAC Speech] System speech synthesis unavailable or dropped, attempting offline word stitching (${voiceToStream})`);
    try {
      const stitchedWav = await synthesizeOfflineSentence(formattedText, voiceToStream, options?.sentenceWords);
      if (speechId !== latestSpeechRequestId) return;
      if (stitchedWav && isAudioPayload(stitchedWav)) {
        console.log(`[AAC Speech] Playing multi-word sentence via stitched offline recordings (${voiceToStream})`);
        const played = await playAudioUrl(stitchedWav, formattedText, calibratedRate, speechId);
        if (played || speechId !== latestSpeechRequestId) return;
      }
    } catch (stitchErr) {
      console.warn('[AAC Speech] Offline sentence stitching error:', stitchErr);
    }

    // Final fallback: non-intrusive speak chime if all synthesis mechanisms failed
    if (speechId === latestSpeechRequestId) {
      playChime('speak');
    }
    return;
  }

  // 3. Single Word Vocalization
  // 3a. Priority for System Persona: Direct Synchronous Native Browser SpeechSynthesis
  if (selectedPersonaId === 'system') {
    let sysReported = false;
    const reportSys = () => {
      if (sysReported) return;
      sysReported = true;
      recordReport('system_speech', false, 0, 0, 0, 0, 0);
    };
    const singleSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
      ...options,
      voicePersona: selectedPersonaId,
      pitch: calibratedPitch,
      rate: calibratedRate,
      force: options?.force,
      onAudibleStart: reportSys,
    }, notifySpeechState);
    if (singleSuccess || speechId !== latestSpeechRequestId) {
      reportSys();
      return;
    }
  }

  // 3b. Local Audio Cache (L1 RAM + L2 CacheStorage) for neural voices
  const localCachedSingle = await getLocalCacheOnly(streamUrl, cacheKey);
  if (speechId !== latestSpeechRequestId) return;
  if (localCachedSingle && isAudioPayload(localCachedSingle.buffer)) {
    console.log(`[AAC Speech] Playing single word via local cache (${selectedPersonaId})`);
    const played = await playAudioUrl(localCachedSingle.buffer, formattedText, calibratedRate, speechId, undefined, cacheKey, (t) => {
      recordReport('local_cache', true, 0, 0, 0, t.audioDecodeMs, t.playbackSchedulingMs);
    });
    if (played || speechId !== latestSpeechRequestId) return;
  }

  // 3c. Piper On-Device Neural Synthesis for Single Word
  const effectiveSinglePersona = (selectedPersonaId === 'system' || !selectedPersonaId) ? voiceToStream : selectedPersonaId;
  const piperVoiceId = resolvePiperVoiceId(effectiveSinglePersona, normalizedLang);
  const piperReady = piperVoiceId ? isPiperVoiceReadySync(effectiveSinglePersona, normalizedLang) : false;
  if (piperReady || (selectedPersonaId === 'system' && piperVoiceId)) {
    notifySpeechPreparing(true, formattedText);
    try {
      const piperBuf = await synthesizeWithPiper(formattedText, effectiveSinglePersona, normalizedLang, {
        timeoutMs: 3500,
        isCancelled: () => speechId !== latestSpeechRequestId,
      });
      notifySpeechPreparing(false, null);
      if (speechId !== latestSpeechRequestId) return;
      if (piperBuf && isAudioPayload(piperBuf)) {
        console.log(`[AAC Speech] Playing single word via Piper neural synthesis (${effectiveSinglePersona})`);
        const { onnxInferenceMs, phonemizeMs } = getLastPiperTimings();
        const blob = new Blob([piperBuf], { type: 'audio/wav' });
        const blobUrl = URL.createObjectURL(blob);
        audioMemoryCache.set(cacheKey, { blobUrl, buffer: piperBuf });
        if (typeof window !== 'undefined' && 'caches' in window) {
          const fullUrl = new URL(streamUrl, window.location.origin).href;
          const resToCache = new Response(piperBuf.slice(0), {
            headers: {
              'content-type': 'audio/wav',
              'cache-control': 'public, max-age=31536000, immutable',
            },
          });
          caches.open(TTS_CACHE_NAME).then((c) => c.put(fullUrl, resToCache)).catch(() => {});
        }
        const played = await playAudioUrl(piperBuf, formattedText, calibratedRate, speechId, undefined, cacheKey, (t) => {
          recordReport('piper', false, 0, phonemizeMs, onnxInferenceMs, t.audioDecodeMs, t.playbackSchedulingMs);
        });
        if (played || speechId !== latestSpeechRequestId) return;
      }
    } catch (piperErr) {
      notifySpeechPreparing(false, null);
      console.warn('[AAC Speech] Piper word synthesis error:', piperErr);
    }
  } else if (piperVoiceId) {
    preloadPiperVoice(effectiveSinglePersona, normalizedLang).catch(() => {});
  }

  // 3d. Native Browser SpeechSynthesis Fallback:
  if (speechId !== latestSpeechRequestId) return;
  if (selectedPersonaId !== 'system') {
    console.log(`[AAC Speech] Single word falling back to system speech synthesis (${selectedPersonaId})`);
    let singleSystemReported = false;
    const reportSingleAudible = () => {
      if (singleSystemReported) return;
      singleSystemReported = true;
      recordReport('system_speech', false, 0, 0, 0, 0, 0);
    };
    const singleSuccess = await speakWithBrowserSpeechSynthesis(formattedText, {
      ...options,
      voicePersona: selectedPersonaId,
      pitch: calibratedPitch,
      rate: calibratedRate,
      force: options?.force,
      onAudibleStart: reportSingleAudible,
    }, notifySpeechState);
    if (singleSuccess) {
      reportSingleAudible();
      return;
    }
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
        console.log('[AAC Speech] AudioContext suspended, attempting resume');
        await ctx.resume().catch(() => {});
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
        const verifiedBuffer = ensureWavHeader(arrayBuffer, 24000);
        if (!verifiedBuffer) {
          console.warn('[AAC Speech] Non-audio payload rejected from Web Audio decode.');
          return false;
        }

        let audioBuffer: AudioBuffer | null = null;
        let decodeDurationMs = 0;

        if (cacheKey && decodedAudioBufferCache.has(cacheKey)) {
          audioBuffer = decodedAudioBufferCache.get(cacheKey)!;
          decodeDurationMs = 0;
        } else {
          const tDecode0 = performance.now();
          audioBuffer = await new Promise<AudioBuffer>((resolve, reject) => {
            ctx.decodeAudioData(verifiedBuffer.slice(0), resolve, reject);
          });
          decodeDurationMs = Math.round(performance.now() - tDecode0);

          if (cacheKey && audioBuffer) {
            if (decodedAudioBufferCache.size >= 150) {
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
        const mimeType = isMp3 ? 'audio/mpeg' : 'audio/wav';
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

/**
 * Play recorded caregiver voice clip for AAC tile
 */
export async function playVoiceRecording(src: string, label: string = 'Voice'): Promise<boolean> {
  return playAudioUrl(src, label);
}

if (typeof window !== 'undefined') {
  (window as any).__beeyouSpeakText = speakText;
}
