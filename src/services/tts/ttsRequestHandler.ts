import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import https from 'https';
import type { Request, Response as ExpressResponse } from 'express';
import {
  defaultRateLimitStore,
  getClientIp,
} from '../sharedRateLimitStore';
import { getVoicePersonaById, TTS_GENERATION_VERSION } from '../../data/voicePersonasData';
import {
  getAudioFromCloudStorage,
} from '../cloudStorageTtsCache';
import { getTtsCacheControlDirective, isApprovedVocabulary } from '../approvedVocabularyService';
import {
  ALLOWED_LANGUAGES,
  normalizeLanguageCode,
  validateTextInput,
} from './ttsValidation';
import { usageBudgetTracker } from './usageBudgetTracker';
import {
  TTS_CACHE_DIR,
  ttsAudioCache,
  inFlightTtsGenerations,
  scheduleDiskCacheLifecycleCheck,
} from './ttsDiskCacheManager';
import { ensureValidWavContainer } from './wavContainerUtils';

// Per-User Quota Constants
const TTS_BURST_LIMIT_PER_MIN = 120; // Max 120 speech generations per minute per IP/user
const TTS_DAILY_LIMIT_PER_USER = 1000; // Max 1000 speech generations per 24 hours per IP/user

/**
 * Asynchronously locates the first matching audio file on disk without blocking the event loop.
 */
async function findExistingDiskFile(candidates: (string | null | undefined)[]): Promise<string | null> {
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      await fs.promises.access(candidate, fs.constants.R_OK);
      return candidate;
    } catch {}
  }
  return null;
}

/**
 * Handle Text-to-Speech Requests with Validation, Timeouts, Multi-Tier Caching, and Abuse Protection.
 * Supports neural persona streaming across Kids, Teens, Caring, and Professional categories.
 */
export async function handleTtsRequest(req: Request, res: ExpressResponse): Promise<void> {
  const rawText = req.query.text;
  const rawLang = req.query.lang || 'en';
  const rawVoice = (req.query.voice || 'puck').toString().trim().toLowerCase();

  // 1. Text Validation
  const textValidation = validateTextInput(rawText, 150);
  if (!textValidation.valid) {
    res.status(400).send(textValidation.error);
    return;
  }
  const cleanText = textValidation.cleanText!;

  // 2. Language Validation
  const normalizedLang = normalizeLanguageCode(rawLang);
  if (!normalizedLang) {
    res.status(400).send(`Unsupported language code '${rawLang}'. Supported languages are: ${Array.from(ALLOWED_LANGUAGES).join(', ')}`);
    return;
  }

  // Determine Voice & Style from 20-Voice Catalog
  const persona = getVoicePersonaById(rawVoice);
  const voiceKey = persona.id.toLowerCase();

  // Explicit TTS Generation Version from query param or default engine version
  const ttsVersion = (req.query.v || TTS_GENERATION_VERSION).toString().trim().toLowerCase();

  const clientIp = getClientIp(req);
  // Normalize text for hashing: strip trailing sentence punctuation so "Want" and "Want." hit the exact same cache file
  const cacheKeyText = cleanText.trim().replace(/[.!?]+$/, '').toLowerCase();
  const literalKeyText = cleanText.trim().toLowerCase();
  const hashKey = crypto.createHash('md5').update(`${ttsVersion}_${voiceKey}_${normalizedLang}_${cacheKeyText}`).digest('hex');
  const literalHashKey = crypto.createHash('md5').update(`${ttsVersion}_${voiceKey}_${normalizedLang}_${literalKeyText}`).digest('hex');
  const cacheKey = `${ttsVersion}_${voiceKey}_${normalizedLang}_${cacheKeyText}`;
  const diskPathWav = path.join(TTS_CACHE_DIR, `${ttsVersion}_${voiceKey}_${normalizedLang}_${hashKey}.wav`);
  const literalDiskPathWav = path.join(TTS_CACHE_DIR, `${ttsVersion}_${voiceKey}_${normalizedLang}_${literalHashKey}.wav`);
  const diskPathMp3 = path.join(TTS_CACHE_DIR, `${ttsVersion}_${voiceKey}_${normalizedLang}_${hashKey}.mp3`);
  const literalDiskPathMp3 = path.join(TTS_CACHE_DIR, `${ttsVersion}_${voiceKey}_${normalizedLang}_${literalHashKey}.mp3`);
  const legacyDiskPathMp3 = path.join(TTS_CACHE_DIR, `${normalizedLang}_${hashKey}.mp3`);

  // Determine appropriate HTTP caching policy based on vocabulary sensitivity
  // Approved built-in AAC vocabulary receives public edge caching
  // Arbitrary custom user phrases receive private no-store headers to prevent CDN/shared-cache storage
  const isApproved = isApprovedVocabulary(cleanText);
  const cacheControlDirective = getTtsCacheControlDirective(cleanText);

  const applyTtsHeaders = (targetRes: ExpressResponse, contentType?: string) => {
    if (contentType) {
      targetRes.setHeader('Content-Type', contentType);
    }
    targetRes.setHeader('Cache-Control', cacheControlDirective);
    targetRes.setHeader('ETag', `"${hashKey}"`);
    if (!isApproved) {
      targetRes.setHeader('Pragma', 'no-cache');
      targetRes.setHeader('Expires', '0');
    }
  };

  // 3. L1 In-Memory Cache Check (0ms latency, zero upstream calls)
  const cached = ttsAudioCache.get(cacheKey) || ttsAudioCache.get(`${ttsVersion}_${voiceKey}_${normalizedLang}_${literalKeyText}`);
  if (cached) {
    usageBudgetTracker.recordTtsCacheHit();
    console.log(`[TTS Cache HIT L1] "${cleanText}" (${persona.name}, ${normalizedLang}) - 0 API calls ($0.00)`);
    if (req.headers['if-none-match'] === `"${hashKey}"`) {
      applyTtsHeaders(res);
      res.status(304).end();
      return;
    }
    applyTtsHeaders(res, cached.contentType);
    res.send(cached.buffer);
    return;
  }

  // 4. Single-Flight Coalescing: Join in-flight generation if already in progress
  if (inFlightTtsGenerations.has(cacheKey)) {
    console.log(`[TTS Single-Flight JOIN] Concurrent request joined in-flight generation: "${cleanText}" (${persona.name}, ${normalizedLang}) - 0 extra Gemini calls ($0.00)`);
    try {
      const joined = await inFlightTtsGenerations.get(cacheKey)!;
      if (joined) {
        usageBudgetTracker.recordTtsCacheHit();
        if (req.headers['if-none-match'] === `"${hashKey}"`) {
          applyTtsHeaders(res);
          res.status(304).end();
          return;
        }
        applyTtsHeaders(res, joined.contentType);
        res.send(joined.buffer);
        return;
      }
    } catch (joinErr) {
      console.warn('[TTS Single-Flight Join Error]:', joinErr);
    }

    if (voiceKey !== 'system') {
      res.status(503).json({
        error: 'VoiceStreamUnavailable',
        message: 'Voice stream unavailable. Falling back to on-device Piper or system speech.',
      });
      return;
    }
    res.status(500).send('TTS internal error');
    return;
  }

  // Not in flight: This request is the designated LEADER for this phrase!
  // Register leader promise IMMEDIATELY and SYNCHRONOUSLY before any async operations!
  let resolveLeader!: (val: { buffer: Buffer; contentType: string } | null) => void;
  const leaderPromise = new Promise<{ buffer: Buffer; contentType: string } | null>((res) => {
    resolveLeader = res;
  });

  inFlightTtsGenerations.set(cacheKey, leaderPromise);

  let quotaBlocked: { status: number; message: string; retryAfterSec: number } | null = null;
  let reservationDate: string | null = null;
  let reservationKept = false;

  (async () => {
    try {
      // 4a. L3 Persistent Disk Cache Check (Non-blocking async)
      let diskFile = await findExistingDiskFile([
        diskPathWav,
        literalDiskPathWav,
        diskPathMp3,
        literalDiskPathMp3,
        legacyDiskPathMp3,
      ]);

      if (!diskFile && voiceKey !== 'puck') {
        const puckHash = crypto.createHash('md5').update(`${ttsVersion}_puck_${normalizedLang}_${cacheKeyText}`).digest('hex');
        const puckLitHash = crypto.createHash('md5').update(`${ttsVersion}_puck_${normalizedLang}_${literalKeyText}`).digest('hex');
        const puckWav = path.join(TTS_CACHE_DIR, `${ttsVersion}_puck_${normalizedLang}_${puckHash}.wav`);
        const puckLitWav = path.join(TTS_CACHE_DIR, `${ttsVersion}_puck_${normalizedLang}_${puckLitHash}.wav`);
        const puckMp3 = path.join(TTS_CACHE_DIR, `${ttsVersion}_puck_${normalizedLang}_${puckHash}.mp3`);
        const puckLitMp3 = path.join(TTS_CACHE_DIR, `${ttsVersion}_puck_${normalizedLang}_${puckLitHash}.mp3`);
        diskFile = await findExistingDiskFile([puckWav, puckLitWav, puckMp3, puckLitMp3]);
      }

      if (diskFile) {
        try {
          let fileBuffer: Buffer = await fs.promises.readFile(diskFile);
          let contentType = diskFile.endsWith('.wav') ? 'audio/wav' : 'audio/mpeg';

          if (contentType === 'audio/wav') {
            const { buffer: validatedBuffer, isNativeWav } = ensureValidWavContainer(fileBuffer);
            if (!isNativeWav) {
              fileBuffer = validatedBuffer;
              fs.promises.writeFile(diskFile, fileBuffer).catch(() => {});
            }
          }

          const diskResult = { buffer: fileBuffer, contentType };
          ttsAudioCache.set(cacheKey, diskResult);
          usageBudgetTracker.recordTtsCacheHit();
          console.log(`[TTS Cache HIT L3 Disk] "${cleanText}" (${persona.name}, ${normalizedLang}) - 0 API calls ($0.00)`);
          resolveLeader(diskResult);
          return;
        } catch {}
      }

      // 4b. Persistent Cloud Object Storage Check (Firebase Storage / GCS / Vercel Durable Cache)
      try {
        const cloudRaw = await getAudioFromCloudStorage(voiceKey, normalizedLang, hashKey, ttsVersion);
        if (cloudRaw) {
          const contentType = 'audio/wav';
          const { buffer: cloudBuffer } = ensureValidWavContainer(cloudRaw);
          const cloudResult = { buffer: cloudBuffer, contentType };
          ttsAudioCache.set(cacheKey, cloudResult);
          fs.promises.writeFile(diskPathWav, cloudBuffer).then(() => {
            scheduleDiskCacheLifecycleCheck();
          }).catch(() => {});
          usageBudgetTracker.recordTtsCacheHit();
          resolveLeader(cloudResult);
          return;
        }
      } catch {}

      // 4c. Per-User Quota Check (Only charged on cache miss for actual upstream generation)
      const minuteQuota = await defaultRateLimitStore.hit(`tts:burst:${clientIp}`, TTS_BURST_LIMIT_PER_MIN, 60 * 1000, 'ip');
      if (!minuteQuota.allowed) {
        quotaBlocked = {
          status: 429,
          message: 'Audio generation limit reached. Please wait a moment before requesting more audio.',
          retryAfterSec: minuteQuota.retryAfterSec,
        };
        resolveLeader(null);
        return;
      }

      const dailyQuota = await defaultRateLimitStore.hit(`tts:daily:${clientIp}`, TTS_DAILY_LIMIT_PER_USER, 24 * 60 * 60 * 1000, 'ip');
      if (!dailyQuota.allowed) {
        quotaBlocked = {
          status: 429,
          message: 'Daily audio generation quota exceeded for this device. Please try again tomorrow.',
          retryAfterSec: dailyQuota.retryAfterSec,
        };
        resolveLeader(null);
        return;
      }

      // 4d. Atomic Global Budget Reservation (Only leader reserves budget)
      const budgetRes = await usageBudgetTracker.reserveTtsBudget();
      if (!budgetRes.allowed) {
        quotaBlocked = {
          status: 429,
          message: budgetRes.error || 'Daily upstream TTS generation limit reached. Cached audio remains fully available.',
          retryAfterSec: budgetRes.retryAfterSec || 3600,
        };
        resolveLeader(null);
        return;
      }
      reservationDate = budgetRes.date;

      // 4e. Instant Google TTS generation via native fetch (~180ms response time, zero rate limits, all languages)
      const lowerNorm = (normalizedLang || '').toLowerCase();
      const normLang = (lowerNorm === 'fr_ca' || lowerNorm === 'fr-ca')
        ? 'fr-CA'
        : (lowerNorm.startsWith('fr')
          ? 'fr'
          : (lowerNorm.startsWith('zh') ? 'zh-CN' : lowerNorm.substring(0, 2)));
      
      // Split text into chunks if it exceeds Google Translate TTS length limit (180 chars)
      const textChunks: string[] = [];
      if (cleanText.length <= 180) {
        textChunks.push(cleanText);
      } else {
        const sentences = cleanText.split(/(?<=[.!?])\s+/);
        let curr = '';
        for (const s of sentences) {
          if ((curr + ' ' + s).trim().length <= 180) {
            curr = (curr + ' ' + s).trim();
          } else {
            if (curr) textChunks.push(curr);
            if (s.length <= 180) {
              curr = s;
            } else {
              const words = s.split(/\s+/);
              curr = '';
              for (const w of words) {
                if ((curr + ' ' + w).trim().length <= 180) {
                  curr = (curr + ' ' + w).trim();
                } else {
                  if (curr) textChunks.push(curr);
                  curr = w;
                }
              }
            }
          }
        }
        if (curr) textChunks.push(curr);
      }

      const chunkBuffers: Buffer[] = [];
      let allChunksOk = true;

      for (const chunk of textChunks) {
        const targetUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(normLang)}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
        try {
          const buf = await new Promise<Buffer>((resolve, reject) => {
            const req = https.get(targetUrl, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': 'https://translate.google.com/',
              },
            }, (response) => {
              if (response.statusCode !== 200) {
                response.resume();
                return reject(new Error(`Google TTS status ${response.statusCode}`));
              }
              const chunks: Buffer[] = [];
              response.on('data', (c) => chunks.push(c));
              response.on('end', () => resolve(Buffer.concat(chunks)));
            });
            req.on('error', reject);
            req.setTimeout(4500, () => {
              req.destroy(new Error('Google TTS request timeout'));
            });
          });

          if (buf.length > 50) {
            chunkBuffers.push(buf);
          } else {
            allChunksOk = false;
            break;
          }
        } catch (fetchErr: any) {
          allChunksOk = false;
          console.warn('[Google TTS Debug] Upstream request error:', fetchErr?.message || fetchErr);
          break;
        }
      }

      if (allChunksOk && chunkBuffers.length > 0) {
        const combinedBuf = chunkBuffers.length === 1 ? chunkBuffers[0] : Buffer.concat(chunkBuffers);
        const ct = 'audio/mpeg';
        const googleResult = { buffer: combinedBuf, contentType: ct };
        reservationKept = true;
        console.log(`[TTS Instant Stream] Generated: "${cleanText}" (${persona.name}, ${normalizedLang}) [size: ${combinedBuf.length} bytes] - auto-saved to disk cache`);

        // Cache in memory for instant reuse
        ttsAudioCache.set(cacheKey, googleResult);

        // Auto-save to persistent disk cache (.data/tts_cache) with both normalized and literal hash keys
        fs.promises.writeFile(diskPathMp3, combinedBuf).catch(() => {});
        fs.promises.writeFile(literalDiskPathMp3, combinedBuf).catch(() => {});

        resolveLeader(googleResult);
        return;
      }

      resolveLeader(null);
    } catch (googleErr: any) {
      console.warn('[TTS Instant Google Stream Notice]:', googleErr?.message || googleErr);
      resolveLeader(null);
    } finally {
      inFlightTtsGenerations.delete(cacheKey);
      const resDate = reservationDate as string | null;
      if (!reservationKept && resDate) {
        usageBudgetTracker.releaseTtsReservation(resDate).catch(() => {});
      }
    }
  })();

  let result: { buffer: Buffer; contentType: string } | null = null;
  try {
    result = await leaderPromise;
  } catch {
    result = null;
  }

  const blockedStatus = quotaBlocked as { status: number; message: string; retryAfterSec: number } | null;
  if (blockedStatus) {
    res.setHeader('Retry-After', blockedStatus.retryAfterSec);
    res.status(blockedStatus.status).json({
      error: 'Too Many Requests',
      message: blockedStatus.message,
      retryAfter: blockedStatus.retryAfterSec,
    });
    return;
  }

  if (result) {
    if (req.headers['if-none-match'] === `"${hashKey}"`) {
      applyTtsHeaders(res);
      res.status(304).end();
      return;
    }
    applyTtsHeaders(res, result.contentType);
    res.send(result.buffer);
    return;
  }

  if (voiceKey !== 'system') {
    res.status(503).json({
      error: 'NeuralVoiceUnavailable',
      message: 'Gemini neural voice requires a valid API key. Falling back to calibrated on-device speech.',
    });
    return;
  }

  res.status(500).send('TTS internal error');
}
