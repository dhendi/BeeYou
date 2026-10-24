import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Request, Response as ExpressResponse } from 'express';
import {
  defaultRateLimitStore,
  getClientIp,
} from '../sharedRateLimitStore';
import {
  ALLOWED_LANGUAGES,
  normalizeLanguageCode,
  validateTextInput,
} from './ttsValidation';
import { usageBudgetTracker } from './usageBudgetTracker';
import { TRANSLATE_CACHE_DIR } from './ttsDiskCacheManager';

const TRANSLATE_BURST_LIMIT_PER_MIN = 20; // Max 20 dynamic translations per minute per IP/user
const TRANSLATE_DAILY_LIMIT_PER_USER = 200; // Max 200 dynamic translations per 24 hours per IP/user
const TRANSLATE_TIMEOUT_MS = 5000; // 5-second strict upstream timeout

const translateTextCache = new Map<string, string>();

/**
 * Handle Translation Requests with Validation, Timeouts, Multi-Tier Caching, and Abuse Protection.
 */
export async function handleTranslateRequest(req: Request, res: ExpressResponse): Promise<void> {
  const rawText = req.query.text;
  const rawTo = req.query.to || 'es';

  // 1. Text Validation
  const textValidation = validateTextInput(rawText, 150);
  if (!textValidation.valid) {
    res.status(400).json({ error: 'BadRequest', message: textValidation.error });
    return;
  }
  const cleanText = textValidation.cleanText!;

  // 2. Language Validation
  const toLang = normalizeLanguageCode(rawTo);
  if (!toLang) {
    res.status(400).json({
      error: 'BadRequest',
      message: `Unsupported target language '${rawTo}'. Supported languages are: ${Array.from(ALLOWED_LANGUAGES).join(', ')}`,
    });
    return;
  }

  // If target is English or source text is identical, return immediately
  if (toLang === 'en') {
    res.json({ translated: cleanText });
    return;
  }

  const clientIp = getClientIp(req);
  const hashKey = crypto.createHash('md5').update(`${toLang}_${cleanText.toLowerCase()}`).digest('hex');
  const cacheKey = `${toLang}_${cleanText.toLowerCase()}`;
  const diskPath = path.join(TRANSLATE_CACHE_DIR, `${toLang}_${hashKey}.json`);

  // 3. L1 In-Memory Cache Check (0ms latency, zero upstream calls)
  if (translateTextCache.has(cacheKey)) {
    usageBudgetTracker.recordTranslateCacheHit();
    res.json({ translated: translateTextCache.get(cacheKey)! });
    return;
  }

  // 4. L2 Persistent Disk Cache Check (Non-blocking async)
  try {
    const cachedRaw = await fs.promises.readFile(diskPath, 'utf-8');
    const cached = JSON.parse(cachedRaw);
    if (cached?.translated) {
      translateTextCache.set(cacheKey, cached.translated);
      usageBudgetTracker.recordTranslateCacheHit();
      res.json({ translated: cached.translated });
      return;
    }
  } catch {}

  // 5. Per-User Quota Check (Only charged on cache miss that would trigger upstream call)
  const minuteQuota = await defaultRateLimitStore.hit(`translate:burst:${clientIp}`, TRANSLATE_BURST_LIMIT_PER_MIN, 60 * 1000, 'ip');
  if (!minuteQuota.allowed) {
    res.setHeader('Retry-After', minuteQuota.retryAfterSec);
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Translation request rate limit reached. Please wait a moment.',
      retryAfter: minuteQuota.retryAfterSec,
    });
    return;
  }

  const dailyQuota = await defaultRateLimitStore.hit(`translate:daily:${clientIp}`, TRANSLATE_DAILY_LIMIT_PER_USER, 24 * 60 * 60 * 1000, 'ip');
  if (!dailyQuota.allowed) {
    res.setHeader('Retry-After', dailyQuota.retryAfterSec);
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Daily translation quota exceeded for this device. Please try again tomorrow.',
      retryAfter: dailyQuota.retryAfterSec,
    });
    return;
  }

  // 6. Global Daily Budget & Circuit Breaker Check (Atomic Concurrency-Safe Reservation)
  const budgetReservation = await usageBudgetTracker.reserveTranslateBudget();
  if (!budgetReservation.allowed) {
    const retryAfter = budgetReservation.retryAfterSec || 3600;
    res.setHeader('Retry-After', retryAfter);
    res.status(429).json({
      error: 'Too Many Requests',
      message: budgetReservation.error || 'Daily upstream translation limit reached. Cached translations remain available.',
      retryAfter,
    });
    return;
  }

  // 7. Upstream Translation Request with AbortSignal Timeout
  let reservationKept = false;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(toLang)}&dt=t&q=${encodeURIComponent(cleanText)}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(TRANSLATE_TIMEOUT_MS),
    });

    if (!response.ok) {
      res.json({ translated: cleanText });
      return;
    }

    const data: any = await response.json();
    const translated = data?.[0]?.[0]?.[0] || cleanText;
    reservationKept = true;

    // Cache translated response in memory and disk
    if (translateTextCache.size > 2000) {
      const first = translateTextCache.keys().next().value;
      if (first) translateTextCache.delete(first);
    }
    translateTextCache.set(cacheKey, translated);
    fs.promises.writeFile(diskPath, JSON.stringify({ translated, cleanText, toLang, date: new Date().toISOString() })).catch(() => {});

    res.json({ translated });
  } catch (err: any) {
    // If upstream timed out or failed, gracefully fallback to original text without breaking UI
    res.json({ translated: cleanText });
  } finally {
    if (!reservationKept) {
      usageBudgetTracker.releaseTranslateReservation(budgetReservation.date).catch(() => {});
    }
  }
}
