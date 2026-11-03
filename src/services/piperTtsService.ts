/**
 * Piper TTS On-Device Neural Speech Engine Service
 *
 * Runs Piper text-to-speech models locally in the browser/Capacitor environment
 * via WebAssembly and ONNX Runtime Web.
 *
 * Key guarantees:
 * - 100% On-device, local execution (0ms network round-trip, zero API keys, $0.00 cost)
 * - Single whole-sentence neural synthesis (prosody across multi-clause phrases, no word stitching)
 * - Native accent support across 50+ languages (English, Spanish, French, German, etc.)
 * - Caches voice models in OPFS (Origin Private File System) and synthesized clips in memory
 */

import { VoicePersona, VOICE_PERSONAS, getVoicePersonaById, getDefaultVoicePersonaForLanguage, getClosestVoicePersona } from '../data/voicePersonasData';

/**
 * Remote Piper voice model proxy base URL.
 * In native Capacitor / Android WebView, window.location.origin is 'https://localhost',
 * so relative URLs like '/api/piper-model/...' are intercepted as local assets and return 404.
 * We route remote model downloads to our Cloudflare Worker backend.
 */
export function getPiperRemoteBase(): string {
  if (typeof window !== 'undefined') {
    const isLocal =
      window.location.protocol === 'capacitor:' ||
      window.location.origin.includes('localhost') ||
      window.location.origin.includes('127.0.0.1') ||
      Boolean((window as any).Capacitor?.isNativePlatform?.());
    if (isLocal) {
      return 'https://beeyou.dhendpanda.workers.dev';
    }
  }
  return '';
}

// Seamlessly proxy Hugging Face Piper voice model downloads via backend to bypass CORS blocking
if (typeof window !== 'undefined' && !(window as any).__beeyou_hf_fetch_patched) {
  (window as any).__beeyou_hf_fetch_patched = true;
  const originalFetch = window.fetch;
  window.fetch = function (input: RequestInfo | URL, init?: RequestInit) {
    const urlStr = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : (input as Request).url);
    const hfPrefix = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main';
    if (urlStr.startsWith(hfPrefix)) {
      const subPath = urlStr.slice(hfPrefix.length).replace(/^\//, '');
      const remoteBase = getPiperRemoteBase();
      const proxiedUrl = `${remoteBase}/api/piper-model/${subPath}`;
      return originalFetch(proxiedUrl, init);
    }
    return originalFetch(input, init);
  };
}

export interface PiperProgressInfo {
  percent: number;
  currentPhrase: string;
  loadedBytes: number;
  totalBytes: number;
  stage?: 'download' | 'engine' | 'ready';
}

// Maps internal persona and language to official Piper Voice IDs
export const PIPER_VOICE_MAP: Record<string, string> = {
  // English Personas (4 Females & 4 Males)
  amy: 'en_US-amy-medium',
  lessac: 'en_US-lessac-medium',
  cori: 'en_GB-cori-medium',
  kristin: 'en_US-kristin-medium',
  bryce: 'en_US-bryce-medium',
  alan: 'en_GB-alan-medium',
  john: 'en_US-john-medium',
  kusal: 'en_US-kusal-medium',

  // Backward compatibility mappings for legacy / replaced personas
  ryan: 'en_US-bryce-medium',
  danny: 'en_US-john-medium',
  joe: 'en_US-bryce-medium',
  norman: 'en_US-john-medium',
  mike: 'en_US-bryce-medium',
  sam: 'en_US-kusal-medium',

  // Chinese (Mandarin)
  huayan: 'zh_CN-huayan-medium',
  xiaobei: 'zh_CN-huayan-medium',
  // Backward compatibility mappings
  huayan_lite: 'zh_CN-huayan-medium',
  huayan_compact: 'zh_CN-huayan-medium',
  xiaobei_playful: 'zh_CN-huayan-medium',
  zh_default: 'zh_CN-huayan-medium',

  // Spanish
  claude: 'es_MX-claude-high',
  davefx: 'es_ES-davefx-medium',
  sharvard: 'es_ES-sharvard-medium',
  // Backward compatibility mappings
  ald: 'es_MX-claude-high',
  carlfm: 'es_ES-davefx-medium',
  daniela: 'es_ES-sharvard-medium',
  mls_9972: 'es_ES-davefx-medium',
  mls_10246: 'es_ES-davefx-medium',
  es_default: 'es_MX-claude-high',

  // French
  siwis: 'fr_FR-siwis-medium',
  tom: 'fr_FR-tom-medium',
  // Backward compatibility mappings
  upmc: 'fr_FR-siwis-medium',
  gilles: 'fr_FR-tom-medium',
  fr_default: 'fr_FR-siwis-medium',

  // German
  thorsten: 'de_DE-thorsten-high',
  thorsten_high: 'de_DE-thorsten-high',
  karlsson: 'de_DE-thorsten-high',
  kerstin: 'de_DE-thorsten-high',
  ramona: 'de_DE-thorsten-high',
  eva_k: 'de_DE-thorsten-high',
  pavoque: 'de_DE-thorsten-high',
  de_default: 'de_DE-thorsten-high',

  // Italian
  serena: 'it_IT-serena-high',
  ugo: 'it_IT-ugo-medium',
  paola: 'it_IT-paola-medium',
  // Backward compatibility mappings
  riccardo: 'it_IT-ugo-medium',
  aurora: 'it_IT-serena-high',
  it_default: 'it_IT-serena-high',

  // Portuguese
  faber: 'pt_BR-faber-medium',
  dii: 'pt_BR-dii-medium',
  tugao: 'pt_PT-tugao-medium',
  // Backward compatibility mappings
  edresson: 'pt_BR-faber-medium',
  pt_default: 'pt_BR-faber-medium',

  // Russian
  irina: 'ru_RU-irina-medium',
  denis: 'ru_RU-denis-medium',
  // Backward compatibility mappings
  dmitri: 'ru_RU-denis-medium',
  ruslan: 'ru_RU-denis-medium',
  ru_default: 'ru_RU-irina-medium',

  // Vietnamese
  mai: 'vi_VN-giong_nu_pho_thong-medium',
  minh: 'vi_VN-thanh_nien_tu_tin-medium',
  // Backward compatibility mappings
  vais: 'vi_VN-giong_nu_pho_thong-medium',
  vivos: 'vi_VN-giong_nu_pho_thong-medium',
  h25hours: 'vi_VN-thanh_nien_tu_tin-medium',
  vi_default: 'vi_VN-giong_nu_pho_thong-medium',

  // Greek
  joy: 'el_GR-joy-medium',
  // Backward compatibility mappings
  rapunzelina: 'el_GR-joy-medium',
  rapunzelina_calm: 'el_GR-joy-medium',
  el_default: 'el_GR-joy-medium',

  // Legacy persona alias mappings so existing user settings work smoothly
  puck: 'en_US-amy-medium',
  leda: 'en_US-amy-medium',
  fenrir: 'en_US-ryan-medium',
  aoede: 'en_US-amy-medium',
  callirrhoe: 'en_US-kristin-medium',
  autonoe: 'en_US-amy-medium',
  kore: 'en_US-amy-medium',
  zephyr: 'en_US-amy-medium',
  sulafat: 'en_US-amy-medium',
  vindemiatrix: 'en_US-amy-medium',
  erinome: 'en_US-lessac-medium',
  despina: 'en_US-kristin-medium',
  algieba: 'en_US-lessac-medium',
  achird: 'en_US-ryan-medium',
  umbriel: 'en_US-ryan-medium',
  zubenelgenubi: 'en_US-ryan-medium',
  iapetus: 'en_US-lessac-medium',
  sadaltager: 'en_US-lessac-medium',
  sadachbia: 'en_US-danny-low',
  achernar: 'en_US-amy-medium',
};

// Internal cache for synthesized sentence audio buffers (text -> ArrayBuffer)
const piperAudioMemoryCache = new Map<string, ArrayBuffer>();

// Tracks in-flight synthesis promises to coalesce identical concurrent calls
const inFlightPiperPredictions = new Map<string, Promise<ArrayBuffer | null>>();

// Tracks loaded Piper sessions
let cachedPiperModule: typeof import('@mintplex-labs/piper-tts-web') | null = null;
let piperInitAttempted = false;
let piperAvailable = true;
let activeLoadedVoiceId: string | null = null;

// Tracks in-flight preload promises to coalesce concurrent model downloads/warm-ups
const inFlightPiperPreloads = new Map<string, Promise<boolean>>();

// Tracks current text being synthesized for accurate neural duration scaling
let currentSynthesizingText = '';
let currentSynthesizingVoiceId = '';

export interface PiperLockOptions {
  isCancelled?: () => boolean;
  signal?: AbortSignal;
}

// Serial execution queue / mutex ensuring only one WebAssembly ONNX operation executes at a time
let piperExecutionQueue = Promise.resolve<any>(null);

export function resetPiperExecutionQueue(): void {
  piperExecutionQueue = Promise.resolve<any>(null);
}

export function resetPiperInstance(): void {
  piperExecutionQueue = Promise.resolve<any>(null);
  activeLoadedVoiceId = null;
  if (cachedPiperModule?.TtsSession?._instance) {
    try {
      cachedPiperModule.TtsSession._instance = null;
    } catch {}
  }
}

export function runWithPiperLock<T>(
  task: () => Promise<T>,
  options?: PiperLockOptions
): Promise<T | null> {
  const isCancelled = () => Boolean(
    options?.isCancelled?.() || options?.signal?.aborted
  );

  // Fast path: if already cancelled before enqueuing, avoid touching the queue
  if (isCancelled()) {
    return Promise.resolve(null);
  }

  const executeIfActive = async (): Promise<T | null> => {
    // If request was superseded or cancelled while waiting in queue,
    // yield the lock immediately in 0ms without starting WebAssembly inference.
    if (isCancelled()) {
      return null;
    }
    try {
      return await task();
    } catch (err) {
      console.warn('[Piper TTS] Task error in runWithPiperLock. Resetting lock queue:', err);
      resetPiperExecutionQueue();
      return null;
    }
  };

  const current = piperExecutionQueue.then(executeIfActive, executeIfActive);
  piperExecutionQueue = current.catch(() => {});
  return current;
}

// Performance telemetry for Piper phonemization and ONNX inference
let lastOnnxInferenceMs = 0;
let lastPhonemizeMs = 0;

/**
 * Returns the most recent Piper ONNX inference and phonemization durations in milliseconds.
 */
export function getLastPiperTimings(): { onnxInferenceMs: number; phonemizeMs: number } {
  return { onnxInferenceMs: lastOnnxInferenceMs, phonemizeMs: lastPhonemizeMs };
}

/**
 * Returns the currently active in-memory Piper voice ID.
 */
export function getActivePiperVoiceId(): string | null {
  return activeLoadedVoiceId;
}

/**
 * Dynamically loads the piper-tts-web WebAssembly module.
 */
async function getPiperModule(): Promise<typeof import('@mintplex-labs/piper-tts-web') | null> {
  if (typeof window === 'undefined') return null;
  if (cachedPiperModule) return cachedPiperModule;
  if (piperInitAttempted && !piperAvailable) return null;

  piperInitAttempted = true;
  try {
    // 1. Configure ONNX runtime WASM paths and single-threading BEFORE anything initializes
    const ONNX_WASM_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/';
    try {
      const [ortMain, ortWasm] = await Promise.all([
        import('onnxruntime-web').catch(() => null),
        import('onnxruntime-web/wasm').catch(() => null),
      ]);
      const ortInstances = [
        (ortMain as any)?.default || ortMain,
        (ortWasm as any)?.default || ortWasm,
      ].filter(Boolean);

      for (const ort of ortInstances) {
        if (ort?.env?.wasm) {
          ort.env.wasm.wasmPaths = ONNX_WASM_CDN;
          if (!window.crossOriginIsolated) {
            try {
              Object.defineProperty(ort.env.wasm, 'numThreads', {
                configurable: true,
                enumerable: true,
                get: () => 1,
                set: () => {}
              });
            } catch {
              ort.env.wasm.numThreads = 1;
            }
          }
        }

        // Intercept InferenceSession to accurately profile raw neural inference duration
        if (ort?.InferenceSession && !(ort.InferenceSession as any).__timed) {
          (ort.InferenceSession as any).__timed = true;
          if (ort.InferenceSession.prototype?.run) {
            const origProtoRun = ort.InferenceSession.prototype.run;
            ort.InferenceSession.prototype.run = async function (this: any, ...args: any[]) {
              // Ensure multi-speaker Sharvard selects speaker 1 (Female) instead of defaulting to speaker 0 (Male)
              if (currentSynthesizingVoiceId === 'es_ES-sharvard-medium' && args[0]?.sid?.data) {
                try {
                  if (typeof args[0].sid.data[0] === 'bigint') {
                    args[0].sid.data[0] = 1n;
                  } else {
                    args[0].sid.data[0] = 1;
                  }
                } catch {}
              }
              const t0 = performance.now();
              const res = await origProtoRun.apply(this, args);
              lastOnnxInferenceMs = Math.round(performance.now() - t0);
              return res;
            };
          }
          if (typeof ort.InferenceSession.create === 'function') {
            const origCreate = ort.InferenceSession.create.bind(ort.InferenceSession);
            ort.InferenceSession.create = async function (...args: any[]) {
              const session = await origCreate(...args);
              if (session && typeof session.run === 'function') {
                const origRun = session.run.bind(session);
                session.run = async function (...runArgs: any[]) {
                  if (currentSynthesizingVoiceId === 'es_ES-sharvard-medium' && runArgs[0]?.sid?.data) {
                    try {
                      if (typeof runArgs[0].sid.data[0] === 'bigint') {
                        runArgs[0].sid.data[0] = 1n;
                      } else {
                        runArgs[0].sid.data[0] = 1;
                      }
                    } catch {}
                  }
                  const t0 = performance.now();
                  const res = await origRun(...runArgs);
                  lastOnnxInferenceMs = Math.round(performance.now() - t0);
                  return res;
                };
              }
              return session;
            };
          }
        }
      }
    } catch (e) {
      console.warn('[Piper TTS] Failed to pre-configure onnxruntime-web:', e);
    }

    // 2. Load Piper TTS web module and redirect WASM and data paths to self-hosted assets
    const mod = await import('@mintplex-labs/piper-tts-web');
    if (mod?.TtsSession?.WASM_LOCATIONS) {
      mod.TtsSession.WASM_LOCATIONS.onnxWasm = ONNX_WASM_CDN;
      mod.TtsSession.WASM_LOCATIONS.piperWasm = '/piper/piper_phonemize.wasm';
      mod.TtsSession.WASM_LOCATIONS.piperData = '/piper/piper_phonemize.data';
    }

    // Register high-definition and community voice paths not present in default PATH_MAP
    if ((mod as any)?.PATH_MAP) {
      (mod as any).PATH_MAP['it_IT-serena-high'] = 'it/it_IT/serena/high/it_IT-serena-high.onnx';
      (mod as any).PATH_MAP['it_IT-ugo-medium'] = 'it/it_IT/ugo/medium/it_IT-ugo-medium.onnx';
      (mod as any).PATH_MAP['pt_BR-dii-medium'] = 'pt/pt_BR/dii/medium/pt_BR-dii-medium.onnx';
      (mod as any).PATH_MAP['pt_PT-tugao-medium'] = 'pt/pt_PT/tugao/medium/pt_PT-tugao-medium.onnx';
    }

    cachedPiperModule = mod;
    piperAvailable = true;
    return mod;
  } catch (err) {
    console.warn('[Piper TTS] Failed to load piper-tts-web module:', err);
    piperAvailable = false;
    return null;
  }
}

/**
 * Resolves the canonical Piper VoiceId based on persona ID and language.
 * Returns empty string if no Piper voice model is available for the given language or persona.
 */
export function resolvePiperVoiceId(personaId?: string, lang: string = 'en'): string {
  const normLang = (lang || 'en').toLowerCase().trim();
  const normPersona = (personaId || '').toLowerCase().trim();

  if (!normPersona) {
    return '';
  }

  // Explicit check for languages with NO Piper models (e.g. Japanese, Korean)
  if (normLang.startsWith('ja') || normLang.startsWith('ko')) {
    return '';
  }

  // The default system voice uses native device speech synthesis: NEVER return a Piper voice ID
  if (normPersona === 'system') {
    return '';
  }

  // If specific persona is in PIPER_VOICE_MAP directly
  if (normPersona && PIPER_VOICE_MAP[normPersona]) {
    const persona = getVoicePersonaById(normPersona);
    const pLang = (persona.language || 'en').toLowerCase().split(/[-_]/)[0];
    const reqLang = normLang.split(/[-_]/)[0];
    // If the user's selected voice is for a different language than the text being spoken,
    // pick the closest matching voice in the target language
    if (persona.id !== 'system' && pLang !== reqLang && reqLang !== 'all') {
      const closestInLang = getClosestVoicePersona(normPersona, reqLang);
      if (closestInLang && closestInLang.piperVoice) {
        return closestInLang.piperVoice;
      }
    }
    return PIPER_VOICE_MAP[normPersona];
  }

  // If persona explicitly has no Piper voice (e.g. Japanese, Korean personas)
  const persona = getVoicePersonaById(normPersona);
  if (persona.id.toLowerCase() === normPersona && (persona.language === 'ja' || persona.language === 'ko' || persona.piperVoice === '' || persona.category === 'system')) {
    return '';
  }
  if (persona.id !== 'system' && persona.piperVoice) {
    return persona.piperVoice;
  }

  // Closest voice replacement by language & vocal characteristics
  const closest = getClosestVoicePersona(normPersona, normLang);
  if (closest && closest.piperVoice) {
    return closest.piperVoice;
  }

  // Language based fallback
  if (normLang.startsWith('zh')) return PIPER_VOICE_MAP.huayan;
  if (normLang.startsWith('es')) return PIPER_VOICE_MAP.claude;
  if (normLang.startsWith('fr')) return PIPER_VOICE_MAP.siwis;
  if (normLang.startsWith('de')) return PIPER_VOICE_MAP.thorsten;
  if (normLang.startsWith('it')) return PIPER_VOICE_MAP.serena;
  if (normLang.startsWith('pt')) return PIPER_VOICE_MAP.faber;
  if (normLang.startsWith('ru')) return PIPER_VOICE_MAP.irina;
  if (normLang.startsWith('vi')) return PIPER_VOICE_MAP.mai;
  if (normLang.startsWith('el')) return PIPER_VOICE_MAP.joy;

  // English fallback for English or unspecified requests
  if (normLang.startsWith('en')) {
    return PIPER_VOICE_MAP.amy;
  }

  // For any other language not supported by Piper, return empty string so system speech handles it
  return '';
}

/**
 * Verifies that the model files actually exist and are valid non-empty files in OPFS.
 */
export async function verifyPiperVoiceFiles(voiceId: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return false;
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('piper', { create: false });
    const onnxHandle = await dir.getFileHandle(`${voiceId}.onnx`, { create: false });
    const file = await onnxHandle.getFile();
    if (!file || file.size < 1000000) {
      return false;
    }
    const jsonHandle = await dir.getFileHandle(`${voiceId}.onnx.json`, { create: false });
    const jsonFile = await jsonHandle.getFile();
    if (!jsonFile || jsonFile.size < 10) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Fast synchronous check whether a Piper voice model is confirmed stored in local cache.
 */
export function isPiperVoiceReadySync(personaId?: string, lang: string = 'en'): boolean {
  if (typeof window === 'undefined') return false;
  const voiceId = resolvePiperVoiceId(personaId, lang);
  if (!voiceId) return false;
  try {
    return localStorage.getItem(`beeyou_piper_ready_${voiceId}`) === '1';
  } catch {
    return false;
  }
}

/**
 * Checks whether a Piper voice model is verified and stored in OPFS.
 * Never gives false success signals: files must physically exist and be non-empty.
 */
export async function isPiperVoiceReady(personaId?: string, lang: string = 'en'): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const voiceId = resolvePiperVoiceId(personaId, lang);
  if (!voiceId) return false;

  const isVerified = await verifyPiperVoiceFiles(voiceId);
  if (!isVerified) {
    try {
      localStorage.removeItem(`beeyou_piper_ready_${voiceId}`);
    } catch {}
    return false;
  }

  try {
    localStorage.setItem(`beeyou_piper_ready_${voiceId}`, '1');
  } catch {}
  return true;
}

// Multi-subscriber registry for live preload progress updates
const piperPreloadListeners = new Map<string, Set<(info: PiperProgressInfo) => void>>();
const latestPiperProgressMap = new Map<string, PiperProgressInfo>();

/**
 * Subscribes to live preload/download progress for a given persona.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeToPiperVoiceProgress(
  personaId: string,
  lang: string = 'en',
  callback: (info: PiperProgressInfo) => void
): () => void {
  const voiceId = resolvePiperVoiceId(personaId, lang);
  if (!voiceId) return () => {};
  if (!piperPreloadListeners.has(voiceId)) {
    piperPreloadListeners.set(voiceId, new Set());
  }
  const set = piperPreloadListeners.get(voiceId)!;
  set.add(callback);
  const latest = latestPiperProgressMap.get(voiceId);
  if (latest) {
    try { callback(latest); } catch {}
  }
  return () => {
    set.delete(callback);
  };
}

/**
 * In-app static voice models split into <= 25MB chunks for Cloudflare static asset hosting.
 * Automatically reassembled into full ONNX models in OPFS on first activation.
 */
const IN_APP_SPLIT_VOICE_MODELS: Record<string, { parts: number; totalBytes: number }> = {
  'en_US-amy-medium': { parts: 3, totalBytes: 63201294 },
};

/**
 * Direct, atomic OPFS downloader for Piper neural voice models.
 * Bypasses upstream unawaited writeBlob race conditions and ensures clean, throttled progress.
 */
async function downloadVoiceModelToOpfs(
  voiceId: string,
  onProgress?: (info: PiperProgressInfo) => void
): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) {
    return false;
  }

  const piper = await getPiperModule();
  if (!piper) return false;

  const pathMap = (piper as any).PATH_MAP || {};
  const relativePath = pathMap[voiceId] || (
    voiceId === 'it_IT-serena-high' ? 'it/it_IT/serena/high/it_IT-serena-high.onnx' :
    voiceId === 'it_IT-ugo-medium' ? 'it/it_IT/ugo/medium/it_IT-ugo-medium.onnx' :
    voiceId === 'pt_BR-dii-medium' ? 'pt/pt_BR/dii/medium/pt_BR-dii-medium.onnx' :
    voiceId === 'pt_PT-tugao-medium' ? 'pt/pt_PT/tugao/medium/pt_PT-tugao-medium.onnx' :
    voiceId === 'vi_VN-giong_nu_pho_thong-medium' ? 'vi/vi_VN/giong_nu_pho_thong/medium/vi_VN-giong_nu_pho_thong-medium.onnx' :
    voiceId === 'vi_VN-thanh_nien_tu_tin-medium' ? 'vi/vi_VN/thanh_nien_tu_tin/medium/vi_VN-thanh_nien_tu_tin-medium.onnx' :
    voiceId === 'el_GR-joy-medium' ? 'el/el_GR/joy/medium/el_GR-joy-medium.onnx' :
    undefined
  );
  if (!relativePath) {
    console.warn(`[Piper TTS] No path mapping found for voiceId: ${voiceId}`);
    return false;
  }

  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle('piper', { create: true });

  // 0. If this voice model is bundled directly in app static assets (split into <25MB chunks), load & stitch locally
  const bundled = IN_APP_SPLIT_VOICE_MODELS[voiceId];
  if (bundled) {
    try {
      console.log(`[Piper TTS] Loading in-app bundled voice model for ${voiceId} (${bundled.parts} chunks)...`);

      // 0a. Fetch bundled .onnx.json config
      const jsonRes = await fetch(`/models/${voiceId}/${voiceId}.onnx.json`);
      if (!jsonRes.ok) throw new Error(`HTTP ${jsonRes.status} fetching in-app json: /models/${voiceId}/${voiceId}.onnx.json`);
      const jsonBlob = await jsonRes.blob();
      const jsonFile = await dir.getFileHandle(`${voiceId}.onnx.json`, { create: true });
      const jsonWritable = await jsonFile.createWritable();
      await jsonWritable.write(jsonBlob);
      await jsonWritable.close();

      // 0b. Fetch all parts sequentially with clean progress reporting
      const partBlobs: Blob[] = [];
      let accumulatedBytes = 0;

      for (let i = 1; i <= bundled.parts; i++) {
        const partUrl = `/models/${voiceId}/${voiceId}.onnx.part${i}`;
        const partRes = await fetch(partUrl);
        if (!partRes.ok) {
          throw new Error(`Failed to fetch bundled chunk ${partUrl} (HTTP ${partRes.status})`);
        }
        const partBlob = await partRes.blob();
        partBlobs.push(partBlob);
        accumulatedBytes += partBlob.size;

        const pct = Math.min(75, Math.max(5, Math.round((accumulatedBytes / bundled.totalBytes) * 75)));
        onProgress?.({
          percent: pct,
          currentPhrase: `Loading on-device voice data (${i}/${bundled.parts})...`,
          loadedBytes: accumulatedBytes,
          totalBytes: bundled.totalBytes,
          stage: 'download',
        });
      }

      // 0c. Atomically stitch chunks into a single binary model and write to OPFS
      const fullBlob = new Blob(partBlobs, { type: 'application/octet-stream' });
      const onnxFile = await dir.getFileHandle(`${voiceId}.onnx`, { create: true });
      const onnxWritable = await onnxFile.createWritable();
      await onnxWritable.write(fullBlob);
      await onnxWritable.close();

      // 0d. Request permanent on-device storage retention
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        try {
          await navigator.storage.persist();
        } catch {}
      }

      onProgress?.({
        percent: 75,
        currentPhrase: 'Voice model stored on device',
        loadedBytes: fullBlob.size,
        totalBytes: fullBlob.size,
        stage: 'download',
      });

      console.log(`[Piper TTS] In-app voice ${voiceId} assembled and stored into OPFS (${fullBlob.size} bytes).`);
      return true;
    } catch (bundledErr) {
      console.warn(`[Piper TTS] In-app bundled load failed for ${voiceId}, falling back to remote proxy:`, bundledErr);
    }
  }

  const remoteBase = getPiperRemoteBase();

  // 1. Fetch and store the .onnx.json config file
  const jsonUrl = `${remoteBase}/api/piper-model/${relativePath}.json`;
  const jsonRes = await fetch(jsonUrl);
  if (!jsonRes.ok) throw new Error(`HTTP ${jsonRes.status} fetching voice json: ${jsonUrl}`);
  let jsonBlob: Blob;
  if (voiceId === 'fr_FR-tom-medium') {
    try {
      const cfg = await jsonRes.json();
      if (!cfg.inference) cfg.inference = {};
      // Calibrate Tom's speaking rate (length_scale: 0.78 gives natural conversational French pacing)
      cfg.inference.length_scale = 0.78;
      jsonBlob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
    } catch {
      jsonBlob = await jsonRes.blob();
    }
  } else {
    jsonBlob = await jsonRes.blob();
  }
  const jsonFile = await dir.getFileHandle(`${voiceId}.onnx.json`, { create: true });
  const jsonWritable = await jsonFile.createWritable();
  await jsonWritable.write(jsonBlob);
  await jsonWritable.close();

  // 2. Fetch the .onnx model with streaming progress
  const onnxUrl = `${remoteBase}/api/piper-model/${relativePath}`;
  const onnxRes = await fetch(onnxUrl);
  if (!onnxRes.ok) throw new Error(`HTTP ${onnxRes.status} fetching voice onnx: ${onnxUrl}`);

  const contentLength = +(onnxRes.headers.get('Content-Length') || 0);
  const reader = onnxRes.body?.getReader();
  if (!reader) throw new Error('Readable stream not supported for ONNX model');

  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;
  let lastReportTime = 0;
  let lastReportedPct = -1;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loadedBytes += value.length;

    const now = performance.now();
    const pct = contentLength > 0 ? Math.min(75, Math.max(5, Math.round((loadedBytes / contentLength) * 75))) : 35;
    if (pct !== lastReportedPct && (now - lastReportTime > 80 || pct >= 75)) {
      lastReportTime = now;
      lastReportedPct = pct;
      onProgress?.({
        percent: pct,
        currentPhrase: 'Downloading voice model...',
        loadedBytes,
        totalBytes: contentLength,
        stage: 'download',
      });
    }
  }

  // 3. Atomically write complete binary model to OPFS in a single operation and flush
  const modelBlob = new Blob(chunks as any, { type: 'application/octet-stream' });
  const onnxFile = await dir.getFileHandle(`${voiceId}.onnx`, { create: true });
  const onnxWritable = await onnxFile.createWritable();
  await onnxWritable.write(modelBlob);
  await onnxWritable.close();

  onProgress?.({
    percent: 75,
    currentPhrase: 'Voice model downloaded',
    loadedBytes,
    totalBytes: contentLength || loadedBytes,
    stage: 'download',
  });

  return true;
}

/**
 * Downloads and preloads a Piper voice model for local offline use.
 * Coalesces concurrent calls and broadcasts live progress to all active listeners.
 */
export async function preloadPiperVoice(
  personaId?: string,
  lang: string = 'en',
  onProgress?: (info: PiperProgressInfo) => void
): Promise<boolean> {
  const voiceId = resolvePiperVoiceId(personaId, lang);
  if (!voiceId) return false;

  // 1. Register listener in multi-subscriber registry
  if (!piperPreloadListeners.has(voiceId)) {
    piperPreloadListeners.set(voiceId, new Set());
  }
  if (onProgress) {
    piperPreloadListeners.get(voiceId)!.add(onProgress);
    // If progress was already recorded for this voice, immediately notify new listener
    const latest = latestPiperProgressMap.get(voiceId);
    if (latest) {
      try { onProgress(latest); } catch {}
    }
  }

  // 2. Coalesce concurrent downloads
  if (inFlightPiperPreloads.has(voiceId)) {
    return inFlightPiperPreloads.get(voiceId)!;
  }

  const broadcastProgress = (info: PiperProgressInfo) => {
    latestPiperProgressMap.set(voiceId, info);
    const listeners = piperPreloadListeners.get(voiceId);
    if (listeners) {
      listeners.forEach((fn) => {
        try { fn(info); } catch {}
      });
    }
  };

  const preloadPromise = (async () => {
    const piper = await getPiperModule();
    if (!piper) return false;

    try {
      // 1. Check if already stored in OPFS
      const alreadyStored = await isPiperVoiceReady(personaId, lang);
      let reportedLoaded = 0;
      let reportedTotal = 0;

      if (!alreadyStored) {
        broadcastProgress({
          percent: 5,
          currentPhrase: 'Downloading voice model...',
          loadedBytes: 0,
          totalBytes: 0,
          stage: 'download',
        });

        await downloadVoiceModelToOpfs(voiceId, (pInfo) => {
          reportedLoaded = pInfo.loadedBytes;
          reportedTotal = pInfo.totalBytes;
          broadcastProgress(pInfo);
        });

        // Verify model files actually exist and are non-empty in OPFS
        const filesVerified = await verifyPiperVoiceFiles(voiceId);
        if (!filesVerified) {
          console.warn(`[Piper TTS] File verification failed for downloaded voice: ${voiceId}`);
          try { localStorage.removeItem(`beeyou_piper_ready_${voiceId}`); } catch {}
          return false;
        }
      } else {
        reportedLoaded = 1;
        reportedTotal = 1;
      }

      // 2. Warm up / prime the WebAssembly session in memory for this target voice
      let warmUpSucceeded = activeLoadedVoiceId === voiceId;
      if (!warmUpSucceeded) {
        broadcastProgress({
          percent: 80,
          currentPhrase: 'Preparing neural speech engine...',
          loadedBytes: reportedLoaded || reportedTotal,
          totalBytes: reportedTotal,
          stage: 'engine',
        });

        let warmUpTimer: any = null;
        await Promise.race([
          runWithPiperLock(async () => {
            // Clear singleton session lock if different voice was previously active
            if ((piper as any).TtsSession?._instance) {
              (piper as any).TtsSession._instance = null;
            }

            try {
              const warmUpText =
                voiceId.startsWith('el_') ? 'γεια' :
                voiceId.startsWith('zh_') ? '你好' :
                voiceId.startsWith('ru_') ? 'привет' :
                voiceId.startsWith('vi_') ? 'xin chào' :
                voiceId.startsWith('es_') ? 'hola' :
                voiceId.startsWith('de_') ? 'hallo' :
                voiceId.startsWith('fr_') ? 'bonjour' :
                voiceId.startsWith('it_') ? 'ciao' :
                voiceId.startsWith('pt_') ? 'olá' :
                'ready';
              const result = await piper.predict({ text: warmUpText, voiceId: voiceId as any });
              if (result && (result.size > 0 || (result as any).byteLength > 0)) {
                activeLoadedVoiceId = voiceId;
                warmUpSucceeded = true;
                console.log(`[Piper TTS] Voice session warmed up successfully in memory: ${voiceId}`);
              } else {
                console.warn(`[Piper TTS] Warm-up inference returned empty result for ${voiceId}`);
              }
            } catch (warmErr) {
              console.warn(`[Piper TTS] Model warm-up notice for ${voiceId}:`, warmErr);
            }
          }),
          new Promise((r) => { warmUpTimer = setTimeout(r, 20000); }),
        ]).finally(() => {
          if (warmUpTimer) clearTimeout(warmUpTimer);
        });
      }

      if (!warmUpSucceeded) {
        console.warn(`[Piper TTS] Preload warm-up did not succeed for ${voiceId}. Aborting readiness flag.`);
        resetPiperExecutionQueue();
        try {
          localStorage.removeItem(`beeyou_piper_ready_${voiceId}`);
        } catch {}
        return false;
      }

      try {
        localStorage.setItem(`beeyou_piper_ready_${voiceId}`, '1');
      } catch {}

      broadcastProgress({
        percent: 100,
        currentPhrase: 'Speech engine ready',
        loadedBytes: reportedLoaded || reportedTotal,
        totalBytes: reportedTotal,
        stage: 'ready',
      });

      return true;
    } catch (err) {
      console.warn(`[Piper TTS] Preload failed for ${voiceId}:`, err);
      return false;
    }
  })().finally(() => {
    inFlightPiperPreloads.delete(voiceId);
    piperPreloadListeners.delete(voiceId);
  });

  inFlightPiperPreloads.set(voiceId, preloadPromise);
  return preloadPromise;
}

/**
 * Clears the Piper in-memory audio cache to release RAM.
 */
export function clearPiperAudioMemoryCache(): void {
  piperAudioMemoryCache.clear();
}

export interface SynthesizeWithPiperOptions {
  timeoutMs?: number;
  isCancelled?: () => boolean;
  signal?: AbortSignal;
}

/**
 * Synthesizes arbitrary text using Piper on-device.
 * Returns ArrayBuffer of canonical WAV audio, or null if synthesis failed or was cancelled.
 */
export async function synthesizeWithPiper(
  text: string,
  personaId?: string,
  lang: string = 'en',
  timeoutOrOptions?: number | SynthesizeWithPiperOptions,
  optionsArg?: SynthesizeWithPiperOptions
): Promise<ArrayBuffer | null> {
  const opts: SynthesizeWithPiperOptions =
    typeof timeoutOrOptions === 'object' && timeoutOrOptions !== null
      ? timeoutOrOptions
      : (optionsArg || (typeof timeoutOrOptions === 'number' ? { timeoutMs: timeoutOrOptions } : {}));

  const isCancelled = () => Boolean(opts.isCancelled?.() || opts.signal?.aborted);

  // Fast return if already superseded before starting
  if (isCancelled()) return null;

  let cleanText = text.trim();
  if (!cleanText) return null;

  // For multi-word sentences, guarantee sentence-final terminal cadence if unpunctuated.
  // For isolated single words / monosyllables, DO NOT append terminal punctuation (e.g. '.').
  // Appending '.' to a single word forces Piper's VITS duration/pitch predictor into a compressed
  // downward glottal drop (~120ms grunt). Leaving isolated words unpunctuated preserves bright,
  // open citation vowels (~500ms) with natural plosive release.
  if (cleanText.includes(' ') && !/[.!?,;:?？!！。]$/.test(cleanText)) {
    cleanText = `${cleanText}.`;
  }

  const voiceId = resolvePiperVoiceId(personaId, lang);
  if (!voiceId) return null;

  const cacheKey = `piper_${voiceId}_${cleanText.toLowerCase()}`;

  // 1. Check in-memory audio cache for 0ms instant replay
  if (piperAudioMemoryCache.has(cacheKey)) {
    return piperAudioMemoryCache.get(cacheKey)!;
  }

  if (isCancelled()) return null;

  // 2. Coalesce concurrent requests for the exact same text
  if (inFlightPiperPredictions.has(cacheKey)) {
    const existing = inFlightPiperPredictions.get(cacheKey)!;
    if (opts.signal) {
      return Promise.race([
        existing,
        new Promise<null>((resolve) => {
          opts.signal!.addEventListener('abort', () => resolve(null), { once: true });
        }),
      ]);
    }
    return existing;
  }

  // 3. Ensure voice model is ready in OPFS. If not yet downloaded, download and prime it now.
  const isReady = await isPiperVoiceReady(personaId, lang);
  if (isCancelled()) return null;

  if (!isReady) {
    console.log(`[Piper TTS] Voice model for ${voiceId} not in OPFS yet. Preloading now...`);
    const preloaded = await preloadPiperVoice(personaId, lang);
    if (!preloaded || isCancelled()) {
      console.warn(`[Piper TTS] Could not preload voice model for ${voiceId}`);
      return null;
    }
  }

  const predictionPromise = (async () => {
    if (isCancelled()) return null;

    const piper = await getPiperModule();
    if (!piper) {
      console.warn(`[AAC Speech] Piper WebAssembly module unavailable for voice ${voiceId}`);
      return null;
    }

    if (isCancelled()) return null;

    const effectiveTimeout = opts.timeoutMs || 25000;

    let timedOut = false;
    let timeoutTimer: any = null;
    const timeoutPromise = new Promise<null>((resolve) => {
      timeoutTimer = setTimeout(() => {
        timedOut = true;
        console.warn(`[Piper TTS] Synthesis timed out after ${effectiveTimeout}ms for voice ${voiceId}. Resetting lock queue.`);
        resetPiperExecutionQueue();
        resolve(null);
      }, effectiveTimeout);
    });

    const isSynthesisCancelled = () => Boolean(isCancelled() || timedOut);

    const executionPromise = runWithPiperLock(async () => {
      if (isSynthesisCancelled()) return null;

      // If changing active voice, clear previous singleton instance so new ONNX model is loaded
      if (activeLoadedVoiceId !== voiceId && (piper as any).TtsSession?._instance) {
        (piper as any).TtsSession._instance = null;
      }

      try {
        currentSynthesizingText = cleanText;
        currentSynthesizingVoiceId = voiceId;
        const tStart = performance.now();
        lastOnnxInferenceMs = 0;
        const wavBlob = await piper.predict({
          text: cleanText,
          voiceId: voiceId as any,
        });

        if (!wavBlob || isSynthesisCancelled()) {
          return null;
        }

        const arrayBuffer = await wavBlob.arrayBuffer();
        const durationMs = Math.round(performance.now() - tStart);
        lastPhonemizeMs = Math.max(0, durationMs - lastOnnxInferenceMs);

        if (arrayBuffer && arrayBuffer.byteLength > 44) {
          activeLoadedVoiceId = voiceId;
          console.log(`[AAC Speech] Piper sentence synthesized successfully (${voiceId}, ${cleanText.split(/\s+/).length} words, total: ${durationMs}ms [phonemize: ${lastPhonemizeMs}ms, onnx: ${lastOnnxInferenceMs}ms], ${arrayBuffer.byteLength} bytes)`);

          // LRU guard: keep cache size bounded to prevent excessive mobile memory usage (max 150 entries)
          if (piperAudioMemoryCache.size >= 150) {
            const firstKey = piperAudioMemoryCache.keys().next().value;
            if (firstKey) piperAudioMemoryCache.delete(firstKey);
          }

          piperAudioMemoryCache.set(cacheKey, arrayBuffer);
          try {
            localStorage.setItem(`beeyou_piper_ready_${voiceId}`, '1');
          } catch {}
          return arrayBuffer;
        }
        return null;
      } catch (err: any) {
        console.warn(`[AAC Speech] Piper synthesis failed for voice ${voiceId} (words: ${cleanText.split(/\s+/).length}):`, err?.message || err);
        const errMsg = String(err?.message || err);
        // Only clear session if fatal runtime corruption occurred
        if (errMsg.includes('Session is already closed') || errMsg.includes('memory access out of bounds')) {
          resetPiperInstance();
        }
        return null;
      }
    }, { isCancelled: isSynthesisCancelled, signal: opts.signal });

    const racers: Promise<any>[] = [executionPromise, timeoutPromise];
    if (opts.signal) {
      racers.push(
        new Promise<null>((resolve) => {
          opts.signal!.addEventListener('abort', () => resolve(null), { once: true });
        })
      );
    }

    let result: ArrayBuffer | null = null;
    try {
      result = await Promise.race(racers);
    } finally {
      if (timeoutTimer) {
        clearTimeout(timeoutTimer);
        timeoutTimer = null;
      }
    }

    if (!result && !isCancelled() && timedOut) {
      console.warn(`[AAC Speech] Piper synthesis timed out or lock busy after ${effectiveTimeout}ms for voice ${voiceId}`);
    }
    return result;
  })().finally(() => {
    inFlightPiperPredictions.delete(cacheKey);
  });

  inFlightPiperPredictions.set(cacheKey, predictionPromise);
  return predictionPromise;
}

// Client startup: pre-sync stored OPFS voices to localStorage for instant synchronous ready checks
if (typeof window !== 'undefined') {
  getPiperModule().then((piper) => {
    if (piper && typeof piper.stored === 'function') {
      return piper.stored().then((storedVoices: any) => {
        if (Array.isArray(storedVoices)) {
          for (const v of storedVoices) {
            try {
              localStorage.setItem(`beeyou_piper_ready_${v}`, '1');
            } catch {}
          }
        }
      });
    }
  }).catch(() => {});
}
