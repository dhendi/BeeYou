import fs from 'fs';
import path from 'path';
import {
  isRtdbConfigured,
  isProductionEnvironment,
  resolveRtdbUrl,
  fetchRtdbWithAuth,
  getSecondsUntilMidnight,
} from '../sharedRateLimitStore';

// -------------------------------------------------------------
// Daily Usage & Budget Tracking (Prevents Upstream Billing Abuse)
// Supports multi-server atomic budget reservations via Firebase RTDB
// with non-blocking local persistence and instant 0ms cache hits.
// -------------------------------------------------------------
export interface DailyUsageMetrics {
  date: string; // YYYY-MM-DD
  ttsUpstreamCalls: number;
  translateUpstreamCalls: number;
  ttsCacheHits: number;
  translateCacheHits: number;
  lastBudgetAlertSent?: number;
}

export interface UsageBudgetTrackerOptions {
  customPath?: string;
  customDbUrl?: string;
  customAuthHeader?: string;
  customFetch?: typeof fetch;
  disableRtdb?: boolean;
  timeoutMs?: number;
  dailyTtsCap?: number;
  dailyTranslateCap?: number;
}

export class UsageBudgetTracker {
  private metricsFile: string;
  private currentMetrics: DailyUsageMetrics;
  private dailyTtsCap = 5000; // Hard cap on daily upstream TTS calls
  private dailyTranslateCap = 5000; // Hard cap on daily upstream translation calls
  private warningThreshold = 0.8; // Warn at 80% capacity
  private options: UsageBudgetTrackerOptions;
  private isDirty = false;
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(options?: string | UsageBudgetTrackerOptions) {
    if (typeof options === 'string') {
      this.options = { customPath: options };
    } else {
      this.options = options || {};
    }

    const dataDir = path.join(process.cwd(), '.data');
    this.metricsFile = this.options.customPath || path.join(dataDir, 'usage_metrics.json');
    if (this.options.dailyTtsCap !== undefined) this.dailyTtsCap = this.options.dailyTtsCap;
    if (this.options.dailyTranslateCap !== undefined) this.dailyTranslateCap = this.options.dailyTranslateCap;

    this.currentMetrics = {
      date: this.getTodayString(),
      ttsUpstreamCalls: 0,
      translateUpstreamCalls: 0,
      ttsCacheHits: 0,
      translateCacheHits: 0,
    };

    this.initStore();
  }

  public isRtdbConfigured(): boolean {
    return isRtdbConfigured(this.options);
  }

  private resolveRtdbUrl(subPath: string): string {
    return resolveRtdbUrl(subPath, this.options.customDbUrl);
  }

  private async fetchRtdb(
    url: string,
    init: RequestInit,
    timeoutMs: number = 3000
  ): Promise<Response> {
    return fetchRtdbWithAuth(url, init, {
      customAuthHeader: this.options.customAuthHeader,
      customFetch: this.options.customFetch,
      timeoutMs,
    });
  }

  private initStore(): void {
    // Non-blocking asynchronous initial file read for fallback/offline cache
    fs.promises
      .readFile(this.metricsFile, 'utf-8')
      .then((raw) => {
        const data = JSON.parse(raw);
        const today = this.getTodayString();
        if (data && data.date === today) {
          this.currentMetrics = {
            date: today,
            ttsUpstreamCalls: Number(data.ttsUpstreamCalls) || 0,
            translateUpstreamCalls: Number(data.translateUpstreamCalls) || 0,
            ttsCacheHits: Number(data.ttsCacheHits) || 0,
            translateCacheHits: Number(data.translateCacheHits) || 0,
            lastBudgetAlertSent: data.lastBudgetAlertSent,
          };
        }
      })
      .catch(() => {});
  }

  private getTodayString(): string {
    return new Date().toISOString().split('T')[0];
  }

  private checkRollover(today?: string): void {
    const target = today || this.getTodayString();
    if (this.currentMetrics.date !== target) {
      this.currentMetrics = {
        date: target,
        ttsUpstreamCalls: 0,
        translateUpstreamCalls: 0,
        ttsCacheHits: 0,
        translateCacheHits: 0,
      };
      this.markDirty();
    }
  }

  private markDirty(): void {
    this.isDirty = true;
    if (!this.flushTimer) {
      this.flushTimer = setTimeout(() => {
        this.flushTimer = null;
        this.flushToDisk().catch(() => {});
      }, 1500);
      this.flushTimer.unref?.();
    }
  }

  public async flushToDisk(): Promise<void> {
    if (!this.isDirty) return;
    this.isDirty = false;

    try {
      const dir = path.dirname(this.metricsFile);
      await fs.promises.mkdir(dir, { recursive: true }).catch(() => {});

      const tempPath = `${this.metricsFile}.${Date.now()}-${Math.random().toString(36).slice(2, 6)}.tmp`;
      await fs.promises.writeFile(tempPath, JSON.stringify(this.currentMetrics, null, 2), 'utf-8');
      await fs.promises.rename(tempPath, this.metricsFile);
    } catch {
      this.isDirty = true;
    }
  }

  public setCapsForTesting(caps: { dailyTtsCap?: number; dailyTranslateCap?: number }): void {
    if (caps.dailyTtsCap !== undefined) this.dailyTtsCap = caps.dailyTtsCap;
    if (caps.dailyTranslateCap !== undefined) this.dailyTranslateCap = caps.dailyTranslateCap;
  }

  /**
   * Concurrency-safe atomic budget reservation for TTS upstream call.
   * Eliminates check-then-act races across distributed server instances.
   */
  public async reserveTtsBudget(targetDate?: string): Promise<{
    allowed: boolean;
    remaining: number;
    date: string;
    error?: string;
    retryAfterSec?: number;
  }> {
    const today = targetDate || this.getTodayString();
    this.checkRollover(today);

    if (this.isRtdbConfigured()) {
      try {
        const url = this.resolveRtdbUrl(`/beeyou/budget_metrics/${today}.json`);
        const maxRetries = 6;
        const timeoutMs = this.options.timeoutMs ?? 4000;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          const getRes = await this.fetchRtdb(
            url,
            {
              method: 'GET',
              headers: { 'X-Firebase-ETag': 'true' },
            },
            timeoutMs
          );

          if (!getRes.ok) {
            throw new Error(`RTDB GET budget metric failed with status ${getRes.status}`);
          }

          const etag = getRes.headers.get('etag');
          if (!etag) {
            throw new Error('RTDB GET budget metric response missing required ETag');
          }

          const text = await getRes.text();
          let existing: DailyUsageMetrics | null = null;
          if (text && text.trim() !== 'null') {
            try {
              existing = JSON.parse(text);
            } catch (jsonErr: any) {
              throw new Error(`RTDB budget metric contains malformed JSON: ${jsonErr?.message || jsonErr}`);
            }
          }

          if (!existing || existing.date !== today) {
            existing = {
              date: today,
              ttsUpstreamCalls: 0,
              translateUpstreamCalls: 0,
              ttsCacheHits: this.currentMetrics.ttsCacheHits,
              translateCacheHits: this.currentMetrics.translateCacheHits,
            };
          }

          if (existing.ttsUpstreamCalls >= this.dailyTtsCap) {
            const retryAfterSec = getSecondsUntilMidnight();
            return {
              allowed: false,
              remaining: 0,
              date: today,
              error: 'Daily upstream TTS generation limit reached. Cached audio remains fully available.',
              retryAfterSec,
            };
          }

          const updated: DailyUsageMetrics = {
            ...existing,
            ttsUpstreamCalls: existing.ttsUpstreamCalls + 1,
            ttsCacheHits: Math.max(existing.ttsCacheHits || 0, this.currentMetrics.ttsCacheHits || 0),
            translateCacheHits: Math.max(existing.translateCacheHits || 0, this.currentMetrics.translateCacheHits || 0),
          };

          const putHeaders: Record<string, string> = {
            'Content-Type': 'application/json',
            'if-match': etag,
          };

          const putRes = await this.fetchRtdb(
            url,
            {
              method: 'PUT',
              headers: putHeaders,
              body: JSON.stringify(updated),
            },
            timeoutMs
          );

          if (putRes.status === 412) {
            const backoff = 20 * Math.pow(2, attempt) + Math.floor(Math.random() * 15);
            await new Promise((r) => setTimeout(r, backoff));
            continue;
          }

          if (!putRes.ok) {
            throw new Error(`RTDB PUT budget metric failed with status ${putRes.status}`);
          }

          this.currentMetrics = updated;
          this.markDirty();
          return {
            allowed: true,
            remaining: Math.max(0, this.dailyTtsCap - updated.ttsUpstreamCalls),
            date: today,
          };
        }

        throw new Error(
          `RTDB budget metric reservation exceeded maximum retries (${maxRetries + 1}) due to continuous 412 conflicts`
        );
      } catch (err: any) {
        console.warn('[UsageBudgetTracker] RTDB reservation error:', err?.message || err);
        if (isProductionEnvironment()) {
          const retryAfterSec = getSecondsUntilMidnight();
          return {
            allowed: false,
            remaining: 0,
            date: today,
            error: 'Authoritative shared spending store is unavailable in production. Cached audio remains available.',
            retryAfterSec,
          };
        }
      }
    } else {
      if (isProductionEnvironment()) {
        console.error('[UsageBudgetTracker] RTDB unconfigured in production. Upstream TTS blocked to protect spending budget.');
        const retryAfterSec = getSecondsUntilMidnight();
        return {
          allowed: false,
          remaining: 0,
          date: today,
          error: 'Authoritative shared spending store is unconfigured in production. Cached audio remains available.',
          retryAfterSec,
        };
      }
    }

    // Production fail-closed guard: Never fall through to local in-memory counters in production
    if (isProductionEnvironment()) {
      const retryAfterSec = getSecondsUntilMidnight();
      return {
        allowed: false,
        remaining: 0,
        date: today,
        error: 'Failed to secure shared budget reservation in production. Cached audio remains available.',
        retryAfterSec,
      };
    }

    // Local fallback atomic check (only permitted in offline development / test / non-production)
    if (this.currentMetrics.ttsUpstreamCalls >= this.dailyTtsCap) {
      const retryAfterSec = getSecondsUntilMidnight();
      return {
        allowed: false,
        remaining: 0,
        date: today,
        error: 'Daily upstream TTS generation limit reached. Cached audio remains fully available.',
        retryAfterSec,
      };
    }

    this.currentMetrics.ttsUpstreamCalls++;
    this.markDirty();
    return {
      allowed: true,
      remaining: Math.max(0, this.dailyTtsCap - this.currentMetrics.ttsUpstreamCalls),
      date: today,
    };
  }

  /**
   * Concurrency-safe atomic refund for failed, timed out, or coalesced TTS upstream call.
   */
  public async releaseTtsReservation(targetDate?: string): Promise<void> {
    const today = targetDate || this.getTodayString();
    if (this.isRtdbConfigured()) {
      try {
        const url = this.resolveRtdbUrl(`/beeyou/budget_metrics/${today}.json`);
        const maxRetries = 4;
        const timeoutMs = this.options.timeoutMs ?? 4000;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          const getRes = await this.fetchRtdb(
            url,
            {
              method: 'GET',
              headers: { 'X-Firebase-ETag': 'true' },
            },
            timeoutMs
          );

          if (!getRes.ok) {
            throw new Error(`RTDB GET budget metric failed with status ${getRes.status}`);
          }

          const etag = getRes.headers.get('etag');
          if (!etag) {
            throw new Error('RTDB GET budget metric response missing required ETag');
          }

          const text = await getRes.text();
          if (!text || text.trim() === 'null') return;

          let existing: DailyUsageMetrics | null = null;
          try {
            existing = JSON.parse(text);
          } catch (jsonErr: any) {
            throw new Error(`RTDB budget metric contains malformed JSON: ${jsonErr?.message || jsonErr}`);
          }

          if (!existing || existing.ttsUpstreamCalls <= 0) return;

          const updated: DailyUsageMetrics = {
            ...existing,
            ttsUpstreamCalls: Math.max(0, existing.ttsUpstreamCalls - 1),
          };

          const putHeaders: Record<string, string> = {
            'Content-Type': 'application/json',
            'if-match': etag,
          };

          const putRes = await this.fetchRtdb(
            url,
            {
              method: 'PUT',
              headers: putHeaders,
              body: JSON.stringify(updated),
            },
            timeoutMs
          );

          if (putRes.status === 412) {
            const backoff = 15 * Math.pow(2, attempt);
            await new Promise((r) => setTimeout(r, backoff));
            continue;
          }

          if (putRes.ok) {
            this.currentMetrics = updated;
            this.markDirty();
            return;
          }
          break;
        }
      } catch (err: any) {
        console.warn('[UsageBudgetTracker] RTDB release failed:', err?.message || err);
        if (isProductionEnvironment()) {
          return;
        }
      }
    }

    if (!isProductionEnvironment()) {
      if (this.currentMetrics.ttsUpstreamCalls > 0) {
        this.currentMetrics.ttsUpstreamCalls--;
        this.markDirty();
      }
    }
  }

  /**
   * Concurrency-safe atomic budget reservation for translation upstream call.
   */
  public async reserveTranslateBudget(targetDate?: string): Promise<{
    allowed: boolean;
    remaining: number;
    date: string;
    error?: string;
    retryAfterSec?: number;
  }> {
    const today = targetDate || this.getTodayString();
    this.checkRollover(today);

    if (this.isRtdbConfigured()) {
      try {
        const url = this.resolveRtdbUrl(`/beeyou/budget_metrics/${today}.json`);
        const maxRetries = 6;
        const timeoutMs = this.options.timeoutMs ?? 4000;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          const getRes = await this.fetchRtdb(
            url,
            {
              method: 'GET',
              headers: { 'X-Firebase-ETag': 'true' },
            },
            timeoutMs
          );

          if (!getRes.ok) {
            throw new Error(`RTDB GET budget metric failed with status ${getRes.status}`);
          }

          const etag = getRes.headers.get('etag');
          if (!etag) {
            throw new Error('RTDB GET budget metric response missing required ETag');
          }

          const text = await getRes.text();
          let existing: DailyUsageMetrics | null = null;
          if (text && text.trim() !== 'null') {
            try {
              existing = JSON.parse(text);
            } catch (jsonErr: any) {
              throw new Error(`RTDB budget metric contains malformed JSON: ${jsonErr?.message || jsonErr}`);
            }
          }

          if (!existing || existing.date !== today) {
            existing = {
              date: today,
              ttsUpstreamCalls: 0,
              translateUpstreamCalls: 0,
              ttsCacheHits: this.currentMetrics.ttsCacheHits,
              translateCacheHits: this.currentMetrics.translateCacheHits,
            };
          }

          if (existing.translateUpstreamCalls >= this.dailyTranslateCap) {
            const retryAfterSec = getSecondsUntilMidnight();
            return {
              allowed: false,
              remaining: 0,
              date: today,
              error: 'Daily upstream translation limit reached. Cached translations remain available.',
              retryAfterSec,
            };
          }

          const updated: DailyUsageMetrics = {
            ...existing,
            translateUpstreamCalls: existing.translateUpstreamCalls + 1,
            ttsCacheHits: Math.max(existing.ttsCacheHits || 0, this.currentMetrics.ttsCacheHits || 0),
            translateCacheHits: Math.max(existing.translateCacheHits || 0, this.currentMetrics.translateCacheHits || 0),
          };

          const putHeaders: Record<string, string> = {
            'Content-Type': 'application/json',
            'if-match': etag,
          };

          const putRes = await this.fetchRtdb(
            url,
            {
              method: 'PUT',
              headers: putHeaders,
              body: JSON.stringify(updated),
            },
            timeoutMs
          );

          if (putRes.status === 412) {
            const backoff = 20 * Math.pow(2, attempt) + Math.floor(Math.random() * 15);
            await new Promise((r) => setTimeout(r, backoff));
            continue;
          }

          if (!putRes.ok) {
            throw new Error(`RTDB PUT budget metric failed with status ${putRes.status}`);
          }

          this.currentMetrics = updated;
          this.markDirty();
          return {
            allowed: true,
            remaining: Math.max(0, this.dailyTranslateCap - updated.translateUpstreamCalls),
            date: today,
          };
        }

        throw new Error(
          `RTDB budget metric reservation exceeded maximum retries (${maxRetries + 1}) due to continuous 412 conflicts`
        );
      } catch (err: any) {
        console.warn('[UsageBudgetTracker] RTDB reservation error:', err?.message || err);
        if (isProductionEnvironment()) {
          const retryAfterSec = getSecondsUntilMidnight();
          return {
            allowed: false,
            remaining: 0,
            date: today,
            error: 'Authoritative shared spending store is unavailable in production. Cached translations remain available.',
            retryAfterSec,
          };
        }
      }
    } else {
      if (isProductionEnvironment()) {
        console.error('[UsageBudgetTracker] RTDB unconfigured in production. Upstream translations blocked to protect spending budget.');
        const retryAfterSec = getSecondsUntilMidnight();
        return {
          allowed: false,
          remaining: 0,
          date: today,
          error: 'Authoritative shared spending store is unconfigured in production. Cached translations remain available.',
          retryAfterSec,
        };
      }
    }

    // Production fail-closed guard: Never fall through to local in-memory counters in production
    if (isProductionEnvironment()) {
      const retryAfterSec = getSecondsUntilMidnight();
      return {
        allowed: false,
        remaining: 0,
        date: today,
        error: 'Failed to secure shared budget reservation in production. Cached translations remain available.',
        retryAfterSec,
      };
    }

    // Local fallback atomic check (only permitted in offline development / test / non-production)
    if (this.currentMetrics.translateUpstreamCalls >= this.dailyTranslateCap) {
      const retryAfterSec = getSecondsUntilMidnight();
      return {
        allowed: false,
        remaining: 0,
        date: today,
        error: 'Daily upstream translation limit reached. Cached translations remain available.',
        retryAfterSec,
      };
    }

    this.currentMetrics.translateUpstreamCalls++;
    this.markDirty();
    return {
      allowed: true,
      remaining: Math.max(0, this.dailyTranslateCap - this.currentMetrics.translateUpstreamCalls),
      date: today,
    };
  }

  /**
   * Concurrency-safe atomic refund for failed or timed out translation upstream call.
   */
  public async releaseTranslateReservation(targetDate?: string): Promise<void> {
    const today = targetDate || this.getTodayString();
    if (this.isRtdbConfigured()) {
      try {
        const url = this.resolveRtdbUrl(`/beeyou/budget_metrics/${today}.json`);
        const maxRetries = 4;
        const timeoutMs = this.options.timeoutMs ?? 4000;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          const getRes = await this.fetchRtdb(
            url,
            {
              method: 'GET',
              headers: { 'X-Firebase-ETag': 'true' },
            },
            timeoutMs
          );

          if (!getRes.ok) {
            throw new Error(`RTDB GET budget metric failed with status ${getRes.status}`);
          }

          const etag = getRes.headers.get('etag');
          if (!etag) {
            throw new Error('RTDB GET budget metric response missing required ETag');
          }

          const text = await getRes.text();
          if (!text || text.trim() === 'null') return;

          let existing: DailyUsageMetrics | null = null;
          try {
            existing = JSON.parse(text);
          } catch (jsonErr: any) {
            throw new Error(`RTDB budget metric contains malformed JSON: ${jsonErr?.message || jsonErr}`);
          }

          if (!existing || existing.translateUpstreamCalls <= 0) return;

          const updated: DailyUsageMetrics = {
            ...existing,
            translateUpstreamCalls: Math.max(0, existing.translateUpstreamCalls - 1),
          };

          const putHeaders: Record<string, string> = {
            'Content-Type': 'application/json',
            'if-match': etag,
          };

          const putRes = await this.fetchRtdb(
            url,
            {
              method: 'PUT',
              headers: putHeaders,
              body: JSON.stringify(updated),
            },
            timeoutMs
          );

          if (putRes.status === 412) {
            const backoff = 15 * Math.pow(2, attempt);
            await new Promise((r) => setTimeout(r, backoff));
            continue;
          }

          if (putRes.ok) {
            this.currentMetrics = updated;
            this.markDirty();
            return;
          }
          break;
        }
      } catch (err: any) {
        console.warn('[UsageBudgetTracker] RTDB release failed:', err?.message || err);
        if (isProductionEnvironment()) {
          return;
        }
      }
    }

    if (!isProductionEnvironment()) {
      if (this.currentMetrics.translateUpstreamCalls > 0) {
        this.currentMetrics.translateUpstreamCalls--;
        this.markDirty();
      }
    }
  }

  public recordTtsCacheHit(targetDate?: string): void {
    const today = targetDate || this.getTodayString();
    this.checkRollover(today);
    this.currentMetrics.ttsCacheHits++;
    this.markDirty();
  }

  public recordTranslateCacheHit(targetDate?: string): void {
    const today = targetDate || this.getTodayString();
    this.checkRollover(today);
    this.currentMetrics.translateCacheHits++;
    this.markDirty();
  }

  public canMakeTtsUpstream(): { allowed: boolean; remaining: number; error?: string } {
    this.checkRollover();
    if (this.currentMetrics.ttsUpstreamCalls >= this.dailyTtsCap) {
      return {
        allowed: false,
        remaining: 0,
        error: 'Daily upstream TTS generation limit reached. Cached audio remains fully available.',
      };
    }
    return { allowed: true, remaining: this.dailyTtsCap - this.currentMetrics.ttsUpstreamCalls };
  }

  public recordTtsUpstream(): void {
    this.checkRollover();
    this.currentMetrics.ttsUpstreamCalls++;
    this.markDirty();
  }

  public canMakeTranslateUpstream(): { allowed: boolean; remaining: number; error?: string } {
    this.checkRollover();
    if (this.currentMetrics.translateUpstreamCalls >= this.dailyTranslateCap) {
      return {
        allowed: false,
        remaining: 0,
        error: 'Daily upstream translation limit reached. Cached translations remain available.',
      };
    }
    return { allowed: true, remaining: this.dailyTranslateCap - this.currentMetrics.translateUpstreamCalls };
  }

  public recordTranslateUpstream(): void {
    this.checkRollover();
    this.currentMetrics.translateUpstreamCalls++;
    this.markDirty();
  }

  public getMetrics(): DailyUsageMetrics {
    this.checkRollover();
    return { ...this.currentMetrics };
  }

  public async getMetricsAsync(targetDate?: string): Promise<DailyUsageMetrics> {
    const today = targetDate || this.getTodayString();
    this.checkRollover(today);

    if (this.isRtdbConfigured()) {
      try {
        const url = this.resolveRtdbUrl(`/beeyou/budget_metrics/${today}.json`);
        const res = await this.fetchRtdb(url, { method: 'GET' }, 3000);
        if (res.ok && res.status !== 204) {
          const text = await res.text();
          if (text && text.trim() !== 'null') {
            const data = JSON.parse(text);
            if (data && data.date === today) {
              this.currentMetrics = {
                date: today,
                ttsUpstreamCalls: Number(data.ttsUpstreamCalls) || 0,
                translateUpstreamCalls: Number(data.translateUpstreamCalls) || 0,
                ttsCacheHits: Number(data.ttsCacheHits) || 0,
                translateCacheHits: Number(data.translateCacheHits) || 0,
                lastBudgetAlertSent: data.lastBudgetAlertSent,
              };
            }
          }
        }
      } catch {}
    }

    return { ...this.currentMetrics };
  }

  public async resetForTesting(targetDate?: string): Promise<void> {
    const today = targetDate || this.getTodayString();
    this.currentMetrics = {
      date: today,
      ttsUpstreamCalls: 0,
      translateUpstreamCalls: 0,
      ttsCacheHits: 0,
      translateCacheHits: 0,
    };
    this.markDirty();
    await this.flushToDisk();

    if (this.isRtdbConfigured()) {
      try {
        const url = this.resolveRtdbUrl(`/beeyou/budget_metrics/${today}.json`);
        await this.fetchRtdb(url, { method: 'DELETE' }, 3000);
      } catch {}
    }
  }

  public destroy(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
  }
}

export const usageBudgetTracker = new UsageBudgetTracker();
