import type { Context } from 'hono';

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

interface WindowBucket {
  timestamps: number[];
}

/**
 * In-memory sliding-window rate limiter with automatic stale bucket cleanup.
 */
export class SlidingWindowLimiter {
  private readonly buckets = new Map<string, WindowBucket>();
  private lastCleanup = Date.now();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  private cleanup(now: number): void {
    if (now - this.lastCleanup < Math.max(this.windowMs, 60_000)) return;
    this.lastCleanup = now;
    const cutoff = now - this.windowMs;
    for (const [key, bucket] of this.buckets.entries()) {
      const fresh = bucket.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        this.buckets.delete(key);
      } else {
        bucket.timestamps = fresh;
      }
    }
  }

  check(key: string, consume = true): RateLimitDecision {
    const now = Date.now();
    this.cleanup(now);
    const cutoff = now - this.windowMs;

    const bucket = this.buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    if (bucket.timestamps.length >= this.maxRequests) {
      const oldest = bucket.timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, bucket);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    if (consume) {
      bucket.timestamps.push(now);
    }
    this.buckets.set(key, bucket);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - bucket.timestamps.length),
      retryAfterSec: 0,
    };
  }

  record(key: string): RateLimitDecision {
    return this.check(key, true);
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}

export function getClientIp(c: Context): string {
  const forwarded = c.req.header('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = c.req.header('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return '127.0.0.1';
}

export interface SecurityLimiters {
  apiGeneral: SlidingWindowLimiter;
  adminLoginFailures: SlidingWindowLimiter;
  orderCreate: SlidingWindowLimiter;
  adminUpload: SlidingWindowLimiter;
}

export function createSecurityLimiters(): SecurityLimiters {
  return {
    apiGeneral: new SlidingWindowLimiter(180, 60_000), // 180 req / min
    adminLoginFailures: new SlidingWindowLimiter(5, 15 * 60_000), // 5 failed logins / 15 min
    orderCreate: new SlidingWindowLimiter(6, 10 * 60_000), // 6 orders / 10 min per IP
    adminUpload: new SlidingWindowLimiter(20, 10 * 60_000), // 20 uploads / 10 min
  };
}
