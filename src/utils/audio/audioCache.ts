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

export const inFlightAudioFetches = new Map<string, Promise<CachedAudioItem | null>>();

/**
 * Resolves the base API URL for TTS requests.
 * Handles native mobile wrappers (Capacitor) where relative URLs fail to resolve to the server.
 */
export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') return '';

  try {
    const custom = localStorage.getItem('beeyou_api_server');
    if (custom) return custom.replace(/\/+$/, '');
  } catch {}

  try {
    const envUrl = (import.meta as any).env?.VITE_API_BASE_URL;
    if (envUrl) return envUrl.replace(/\/+$/, '');
  } catch {}

  // Detect Capacitor native mobile environment (iOS or Android)
  const isCapacitorNative =
    typeof (window as any).Capacitor !== 'undefined' &&
    typeof (window as any).Capacitor?.isNativePlatform === 'function' &&
    Boolean((window as any).Capacitor.isNativePlatform());

  const isNativeProtocol =
    typeof window.location !== 'undefined' &&
    (window.location.origin.startsWith('capacitor://') ||
      window.location.protocol === 'file:' ||
      Boolean((window as any).androidBridge));

  if (isCapacitorNative || isNativeProtocol) {
    return '';
  }

  return '';
}

/**
 * Builds version-scoped TTS stream URL with normalized text and cache-busting query parameter.
 * Normalizing text ensures CacheStorage lookups never miss due to casing ("All Done" vs "All done")
 * or trailing cadence punctuation ("I want food" vs "I want food.").
 */
export function getTtsStreamUrl(voiceId: string, lang: string, text: string, rate?: number): string {
  const base = getApiBaseUrl();
  const normalizedText = text.trim().replace(/[.!?]+$/, '').toLowerCase();
  const rateParam = rate && rate !== 1.0 ? `&rate=${encodeURIComponent(rate.toFixed(2))}` : '';
  return `${base}/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(normalizedText)}&voice=${encodeURIComponent(voiceId.toLowerCase())}${rateParam}&v=${encodeURIComponent(TTS_GENERATION_VERSION)}`;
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

/**
 * Multi-tier Audio Cache Loader (L1 In-Memory -> Client Single-Flight -> L2 Browser CacheStorage -> L3 Server Disk Stream)
 * Deduplicates in-flight requests so simultaneous clicks or prefetch jobs share a single HTTP fetch.
 */
export async function getOrFetchAudioItem(streamUrl: string, cacheKey: string): Promise<CachedAudioItem | null> {
  // 1. Level 1 & 2: Local Cache (RAM & CacheStorage)
  const local = await getLocalCacheOnly(streamUrl, cacheKey);
  if (local) return local;

  // In native Capacitor environment without a configured remote API server, do not attempt network fetch
  const isCapacitorNative =
    typeof (window as any).Capacitor !== 'undefined' &&
    typeof (window as any).Capacitor?.isNativePlatform === 'function' &&
    Boolean((window as any).Capacitor.isNativePlatform());

  if (isCapacitorNative && !getApiBaseUrl()) {
    return null;
  }

  // 1b. Client Single-Flight In-Flight Deduplication:
  // If an audio fetch for this cacheKey is already in flight, share the existing promise
  if (inFlightAudioFetches.has(cacheKey)) {
    return inFlightAudioFetches.get(cacheKey)!;
  }

  const fetchPromise = (async (): Promise<CachedAudioItem | null> => {
    // 3. Level 3: Edge Server Stream (backed by Server-Side Disk Cache in .data/tts_cache)
    try {
      const fullUrl = typeof window !== 'undefined' ? new URL(streamUrl, window.location.origin).href : streamUrl;
      const response = await fetch(streamUrl, {
        signal: AbortSignal.timeout(2200),
      });
      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('audio') && !contentType.includes('octet-stream')) {
          console.warn('[Audio Stream] Invalid content type:', contentType);
          return null;
        }

        const buffer = await response.arrayBuffer();
        if (buffer && buffer.byteLength > 44) {
          if (typeof window !== 'undefined' && 'caches' in window) {
            const responseToCache = new Response(buffer.slice(0), {
              headers: {
                'content-type': contentType || 'audio/wav',
                'cache-control': 'public, max-age=31536000, immutable',
              },
            });
            getOpenedTtsCache()
              .then((cache) => cache?.put(fullUrl, responseToCache))
              .catch((err) => console.warn('[CacheStorage] Write warning:', err));
          }

          const blob = new Blob([buffer], { type: contentType || 'audio/wav' });
          const blobUrl = URL.createObjectURL(blob);

          // LRU Eviction guard for Level 1 memory cache (max 400 entries)
          if (audioMemoryCache.size >= 400) {
            const oldestKey = audioMemoryCache.keys().next().value;
            if (oldestKey) {
              const oldEntry = audioMemoryCache.get(oldestKey);
              if (oldEntry?.blobUrl) URL.revokeObjectURL(oldEntry.blobUrl);
              audioMemoryCache.delete(oldestKey);
            }
          }

          const entry: CachedAudioItem = { blobUrl, buffer };
          audioMemoryCache.set(cacheKey, entry);
          warmDecodedAudioBuffer(cacheKey, buffer);
          return entry;
        }
      }
    } catch (err) {
      console.warn('[Audio Stream] Fetch error:', err);
    }

    return null;
  })();

  inFlightAudioFetches.set(cacheKey, fetchPromise);
  try {
    return await fetchPromise;
  } finally {
    inFlightAudioFetches.delete(cacheKey);
  }
}

export async function getOrFetchAudioBlobUrl(streamUrl: string, cacheKey: string): Promise<string | null> {
  const item = await getOrFetchAudioItem(streamUrl, cacheKey);
  return item ? item.blobUrl : null;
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
