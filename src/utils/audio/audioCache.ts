import { TTS_GENERATION_VERSION } from '../../data/voicePersonasData';
import { getAudioContext } from './context';
import { decodePcmWavSync } from './audioWavEngine';

export interface CachedAudioItem {
  blobUrl: string;
  buffer: ArrayBuffer;
}

export interface SpeechLatencyReport {
  text: string;
  voicePersona: string;
  engine: 'piper' | 'core_audio' | 'local_cache' | 'system_speech' | 'offline_stitching' | 'custom_recording' | 'server_stream';
  isCached: boolean;
  tapToHandlerMs: number;
  voiceResolutionMs: number;
  piperInitMs: number;
  phonemizeMs: number;
  onnxInferenceMs: number;
  audioDecodeMs: number;
  playbackSchedulingMs: number;
  totalToAudibleMs: number;
  timestamp: number;
}

export const audioMemoryCache = new Map<string, CachedAudioItem>();
export const decodedAudioBufferCache = new Map<string, AudioBuffer>();

/**
 * Synchronously retrieves a cached audio item from L1 RAM if present (0ms).
 */
export function getMemoryCacheSync(cacheKey: string): CachedAudioItem | null {
  return audioMemoryCache.get(cacheKey) || null;
}

/**
 * Pre-decodes a 16-bit PCM WAV buffer into a WebAudio AudioBuffer in RAM so the very first tap
 * requires 0ms decoding time.
 */
export function warmDecodedAudioBuffer(cacheKey: string, buffer: ArrayBuffer): AudioBuffer | null {
  if (!cacheKey || !buffer || buffer.byteLength < 44) return null;
  if (decodedAudioBufferCache.has(cacheKey)) {
    return decodedAudioBufferCache.get(cacheKey)!;
  }
  try {
    const ctx = getAudioContext();
    if (!ctx) return null;
    const decoded = decodePcmWavSync(ctx, buffer);
    if (decoded) {
      if (decodedAudioBufferCache.size >= 300) {
        const oldest = decodedAudioBufferCache.keys().next().value;
        if (oldest) decodedAudioBufferCache.delete(oldest);
      }
      decodedAudioBufferCache.set(cacheKey, decoded);
      return decoded;
    }
  } catch {}
  return null;
}

let lastSpeechLatencyReport: SpeechLatencyReport | null = null;

export function getLastSpeechLatencyReport(): SpeechLatencyReport | null {
  return lastSpeechLatencyReport;
}

export function setLastSpeechLatencyReport(report: SpeechLatencyReport): void {
  lastSpeechLatencyReport = report;
}

if (typeof window !== 'undefined') {
  (window as any).__lastAacLatencyReport = () => lastSpeechLatencyReport;
}

export function logLatencyBreakdown(r: SpeechLatencyReport): void {
  console.log(`[AAC Latency Breakdown] "${r.text}" (${r.voicePersona}, engine: ${r.engine}, cached: ${r.isCached}):`);
  console.log(`  Stage 1 (tapToHandler):        ${r.tapToHandlerMs}ms`);
  console.log(`  Stage 2 (voiceResolution):     ${r.voiceResolutionMs}ms`);
  console.log(`  Stage 3 (piperInit):           ${r.piperInitMs}ms`);
  console.log(`  Stage 4 (phonemize):           ${r.phonemizeMs}ms`);
  console.log(`  Stage 5 (onnxInference):       ${r.onnxInferenceMs}ms`);
  console.log(`  Stage 6 (audioDecode):         ${r.audioDecodeMs}ms`);
  console.log(`  Stage 7 (playbackScheduling):  ${r.playbackSchedulingMs}ms`);
  console.log(`  Stage 8 (totalToAudible):      ${r.totalToAudibleMs}ms`);
}

export const TTS_CACHE_NAME = `beeyou-tts-${TTS_GENERATION_VERSION}`;

// Immediately purge obsolete audio caches from previous generations
if (typeof window !== 'undefined' && 'caches' in window) {
  caches.keys().then((keys) => {
    keys.forEach((key) => {
      if (key.startsWith('beeyou-tts-') && key !== TTS_CACHE_NAME) {
        console.log(`[AAC Speech] Purging obsolete audio cache: ${key}`);
        caches.delete(key);
      }
    });
  }).catch(() => {});
}

export function getTtsStreamUrl(voiceId: string, lang: string, text: string, rate?: number): string {
  const normalizedText = text.trim().replace(/[.!?]+$/, '').toLowerCase();
  const rateParam = rate && rate !== 1.0 ? `&rate=${encodeURIComponent(rate.toFixed(2))}` : '';
  return `/__tts_cache__/${encodeURIComponent(voiceId.toLowerCase())}/${encodeURIComponent(lang)}/${encodeURIComponent(normalizedText)}${rateParam}`;
}

/**
 * Builds version-scoped TTS memory cache key distinguishing voice, language, text, rate, and version.
 */
export function getTtsCacheKey(voiceId: string, lang: string, text: string, rate?: number): string {
  const normalized = text.trim().replace(/[.!?]+$/, '').toLowerCase();
  const rateTag = rate && rate !== 1.0 ? `_r${Math.round(rate * 100)}` : '';
  return `${voiceId.toLowerCase()}_${lang}_${normalized}${rateTag}_${TTS_GENERATION_VERSION}`;
}

let openedTtsCachePromise: Promise<Cache | null> | null = null;

function getOpenedTtsCache(): Promise<Cache | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return Promise.resolve(null);
  if (!openedTtsCachePromise) {
    openedTtsCachePromise = caches.open(TTS_CACHE_NAME).catch(() => {
      openedTtsCachePromise = null;
      return null;
    });
  }
  return openedTtsCachePromise;
}

/**
 * Automatically purges stale, obsolete TTS cache partitions from previous engine versions.
 */
export async function cleanupObsoleteAudioCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const keys = await caches.keys();
    for (const key of keys) {
      if (key.startsWith('beeyou-tts-') && key !== TTS_CACHE_NAME) {
        console.log(`[Cache Cleanup] Purging obsolete TTS cache version: ${key}`);
        await caches.delete(key);
      }
    }
  } catch (err) {
    console.warn('[Cache Cleanup] Failed to purge obsolete audio caches:', err);
  }
}

// Run cleanup once on client initialization
if (typeof window !== 'undefined') {
  cleanupObsoleteAudioCaches().catch(() => {});
}

/**
 * Fast synchronous/near-instant local cache lookup (L1 RAM + L2 CacheStorage).
 * Returns immediately (< 10ms) without initiating any network fetch or cloud roundtrip.
 */
export async function getLocalCacheOnly(streamUrl: string, cacheKey: string): Promise<CachedAudioItem | null> {
  // 1. Level 1: In-Memory RAM Cache (Instantaneous 0ms access)
  if (audioMemoryCache.has(cacheKey)) {
    const item = audioMemoryCache.get(cacheKey)!;
    warmDecodedAudioBuffer(cacheKey, item.buffer);
    return item;
  }

  // 2. Level 2: Browser CacheStorage API (Fast local client storage, ~5ms)
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const fullUrl = new URL(streamUrl, window.location.origin).href;
      const canonicalKeyUrl = new URL(`/__tts_cache__/${encodeURIComponent(cacheKey)}`, window.location.origin).href;
      const cache = await getOpenedTtsCache();
      if (cache) {
        const match =
          (await cache.match(canonicalKeyUrl)) ||
          (await cache.match(fullUrl)) ||
          (await cache.match(streamUrl));
        if (match) {
          const buffer = await match.arrayBuffer();
          if (buffer && buffer.byteLength > 44) {
            const blob = new Blob([buffer], { type: 'audio/wav' });
            const blobUrl = URL.createObjectURL(blob);
            const entry: CachedAudioItem = { blobUrl, buffer };
            if (audioMemoryCache.size >= 400) {
              const oldestKey = audioMemoryCache.keys().next().value;
              if (oldestKey) {
                const oldEntry = audioMemoryCache.get(oldestKey);
                if (oldEntry?.blobUrl) URL.revokeObjectURL(oldEntry.blobUrl);
                audioMemoryCache.delete(oldestKey);
              }
            }
            audioMemoryCache.set(cacheKey, entry);
            warmDecodedAudioBuffer(cacheKey, buffer);
            return entry;
          }
        }
      }
    } catch {
      // Local storage read error; ignore and return null
    }
  }

  return null;
}

export function cachePiperAudio(
  personaId: string,
  lang: string,
  formattedText: string,
  piperBuf: ArrayBuffer
): void {
  const cacheKey = getTtsCacheKey(personaId, lang, formattedText);
  const streamUrl = getTtsStreamUrl(personaId, lang, formattedText);
  const blob = new Blob([piperBuf], { type: 'audio/wav' });
  const blobUrl = URL.createObjectURL(blob);
  if (audioMemoryCache.size >= 400) {
    const oldestKey = audioMemoryCache.keys().next().value;
    if (oldestKey) {
      const oldEntry = audioMemoryCache.get(oldestKey);
      if (oldEntry?.blobUrl) URL.revokeObjectURL(oldEntry.blobUrl);
      audioMemoryCache.delete(oldestKey);
    }
  }
  audioMemoryCache.set(cacheKey, { blobUrl, buffer: piperBuf });
  warmDecodedAudioBuffer(cacheKey, piperBuf);
  if (typeof window !== 'undefined' && 'caches' in window) {
    const fullUrl = new URL(streamUrl, window.location.origin).href;
    const canonicalKeyUrl = new URL(`/__tts_cache__/${encodeURIComponent(cacheKey)}`, window.location.origin).href;
    const headers = {
      'content-type': 'audio/wav',
      'cache-control': 'public, max-age=31536000, immutable',
    };
    getOpenedTtsCache()
      .then((c) => {
        if (!c) return;
        c.put(fullUrl, new Response(piperBuf.slice(0), { headers })).catch(() => {});
        c.put(canonicalKeyUrl, new Response(piperBuf.slice(0), { headers })).catch(() => {});
      })
      .catch(() => {});
  }
}
