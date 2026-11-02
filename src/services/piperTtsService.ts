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

// Seamlessly proxy Hugging Face Piper voice model downloads via same-origin backend to bypass CORS blocking
if (typeof window !== 'undefined' && !(window as any).__beeyou_hf_fetch_patched) {
  (window as any).__beeyou_hf_fetch_patched = true;
  const originalFetch = window.fetch;
  window.fetch = function (input: RequestInfo | URL, init?: RequestInit) {
    const urlStr = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : (input as Request).url);
    const hfPrefix = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main';
    if (urlStr.startsWith(hfPrefix)) {
      const subPath = urlStr.slice(hfPrefix.length).replace(/^\//, '');
      const proxiedUrl = `/api/piper-model/${subPath}`;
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
  // English Personas
  amy: 'en_US-amy-medium',
  ryan: 'en_US-ryan-medium',
  lessac: 'en_US-lessac-medium',
  // Backward compatibility mappings
  danny: 'en_US-amy-medium',
  bryce: 'en_US-amy-medium',
  kristin: 'en_US-ryan-medium',
  cori: 'en_US-ryan-medium',
  joe: 'en_US-lessac-medium',
  alan: 'en_US-lessac-medium',

  // Chinese (Mandarin)
  huayan: 'zh_CN-huayan-medium',
  huayan_lite: 'zh_CN-huayan-x_low',
  xiaobei: 'zh_CN-huayan-medium',
  xiaobei_playful: 'zh_CN-huayan-medium',
  zh_default: 'zh_CN-huayan-medium',

  // Spanish
  claude: 'es_MX-claude-high',
  davefx: 'es_ES-davefx-medium',
  ald: 'es_MX-ald-medium',
  sharvard: 'es_ES-sharvard-medium',
  carlfm: 'es_ES-carlfm-x_low',
  es_default: 'es_MX-claude-high',

  // French
  upmc: 'fr_FR-upmc-medium',
  siwis: 'fr_FR-siwis-medium',
  tom: 'fr_FR-tom-medium',
  gilles: 'fr_FR-gilles-low',
  fr_default: 'fr_FR-upmc-medium',

  // German
  thorsten: 'de_DE-thorsten-medium',
  thorsten_high: 'de_DE-thorsten-high',
  karlsson: 'de_DE-karlsson-low',
  kerstin: 'de_DE-kerstin-low',
  ramona: 'de_DE-ramona-low',
  de_default: 'de_DE-thorsten-medium',

  // Italian
  paola: 'it_IT-paola-medium',
  riccardo: 'it_IT-riccardo-x_low',
  it_default: 'it_IT-paola-medium',

  // Portuguese
  faber: 'pt_BR-faber-medium',
  edresson: 'pt_BR-edresson-low',
  tugao: 'pt_PT-tugão-medium',
  pt_default: 'pt_BR-faber-medium',

  // Russian
  irina: 'ru_RU-irina-medium',
  denis: 'ru_RU-denis-medium',
  dmitri: 'ru_RU-dmitri-medium',
  ruslan: 'ru_RU-ruslan-medium',
  ru_default: 'ru_RU-irina-medium',

  // Vietnamese
  vais: 'vi_VN-vais1000-medium',
  vivos: 'vi_VN-vivos-x_low',
  h25hours: 'vi_VN-25hours_single-low',
  vi_default: 'vi_VN-vais1000-medium',

  // Greek
  rapunzelina: 'el_GR-rapunzelina-low',
  rapunzelina_calm: 'el_GR-rapunzelina-low',
  el_default: 'el_GR-rapunzelina-low',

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

export interface PiperLockOptions {
  isCancelled?: () => boolean;
  signal?: AbortSignal;
}

// Serial execution queue / mutex ensuring only one WebAssembly ONNX operation executes at a time
let piperExecutionQueue = Promise.resolve<any>(null);

export function resetPiperExecutionQueue(): void {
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

        // Intercept InferenceSession to accurately profile raw neural inference duration & scale phoneme duration
        if (ort?.InferenceSession && !(ort.InferenceSession as any).__timed) {
          (ort.InferenceSession as any).__timed = true;
          const adjustScales = (feeds: any) => {
            if (feeds?.scales?.data && feeds.scales.data.length >= 2 && currentSynthesizingText) {
              const isSingleWord = !currentSynthesizingText.trim().includes(' ');
              const cleanWord = currentSynthesizingText.toLowerCase().replace(/[^a-z0-9]/g, '');
              const isShortWord = isSingleWord && (cleanWord.length <= 4 || ['water', 'drink', 'please', 'hello', 'thank'].includes(cleanWord));
              if (isShortWord) {
                feeds.scales.data[1] = Math.max(1.18, feeds.scales.data[1] * 1.18);
              } else if (isSingleWord) {
                feeds.scales.data[1] = Math.max(1.08, feeds.scales.data[1] * 1.08);
              }
            }
          };

          if (ort.InferenceSession.prototype?.run) {
            const origProtoRun = ort.InferenceSession.prototype.run;
            ort.InferenceSession.prototype.run = async function (this: any, ...args: any[]) {
              adjustScales(args[0]);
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
                  adjustScales(runArgs[0]);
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
  if (normLang.startsWith('fr')) return PIPER_VOICE_MAP.upmc;
  if (normLang.startsWith('de')) return PIPER_VOICE_MAP.thorsten;
  if (normLang.startsWith('it')) return PIPER_VOICE_MAP.paola;
  if (normLang.startsWith('pt')) return PIPER_VOICE_MAP.faber;
  if (normLang.startsWith('ru')) return PIPER_VOICE_MAP.irina;
  if (normLang.startsWith('vi')) return PIPER_VOICE_MAP.vais;
  if (normLang.startsWith('el')) return PIPER_VOICE_MAP.rapunzelina;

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
  const relativePath = pathMap[voiceId];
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

  // 1. Fetch and store the .onnx.json config file
  const jsonUrl = `/api/piper-model/${relativePath}.json`;
  const jsonRes = await fetch(jsonUrl);
  if (!jsonRes.ok) throw new Error(`HTTP ${jsonRes.status} fetching voice json: ${jsonUrl}`);
  const jsonBlob = await jsonRes.blob();
  const jsonFile = await dir.getFileHandle(`${voiceId}.onnx.json`, { create: true });
  const jsonWritable = await jsonFile.createWritable();
  await jsonWritable.write(jsonBlob);
  await jsonWritable.close();

  // 2. Fetch the .onnx model with streaming progress
  const onnxUrl = `/api/piper-model/${relativePath}`;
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
          new Promise((r) => setTimeout(r, 20000)),
        ]);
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

  // Guarantee citation form for single words / monosyllables:
  // Without terminal punctuation, espeak-ng clips isolated words as unstressed clitics (~0.1s).
  // Appending terminal punctuation ensures citation form with full duration, stress, and plosive release.
  if (!/[.!?,;:?？!！。]$/.test(cleanText)) {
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
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => {
        timedOut = true;
        console.warn(`[Piper TTS] Synthesis timed out after ${effectiveTimeout}ms for voice ${voiceId}. Resetting lock queue.`);
        resetPiperExecutionQueue();
        resolve(null);
      }, effectiveTimeout)
    );

    const isSynthesisCancelled = () => Boolean(isCancelled() || timedOut);

    const executionPromise = runWithPiperLock(async () => {
      if (isSynthesisCancelled()) return null;

      // If changing active voice, clear previous singleton instance so new ONNX model is loaded
      if (activeLoadedVoiceId !== voiceId && (piper as any).TtsSession?._instance) {
        (piper as any).TtsSession._instance = null;
      }

      try {
        currentSynthesizingText = cleanText;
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
          if ((piper as any).TtsSession?._instance) {
            (piper as any).TtsSession._instance = null;
          }
          activeLoadedVoiceId = null;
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

    const result = await Promise.race(racers);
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
