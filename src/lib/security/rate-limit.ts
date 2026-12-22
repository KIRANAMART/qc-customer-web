// Small fixed-window limiter (as in qc-admin-web, KAN-57) for our own routes that cost money.
// It counts in the memory of this server instance: a first line of defence. The hard stop for
// Google is the daily quota of the key (qc-gitops docs/google-maps.md).
import { browserIp } from '@/lib/auth/forwarded-headers';
import { ApiError } from '@/lib/api/errors';

type Window = { count: number; resetAt: number };

export class RateLimiter {
  private readonly windows = new Map<string, Window>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxKeys = 10_000
  ) {}

  /** Seconds to wait, or null while the key is inside its limit. */
  hit(key: string, now = Date.now()): number | null {
    let window = this.windows.get(key);
    if (!window || window.resetAt <= now) {
      if (this.windows.size >= this.maxKeys) this.sweep(now);
      window = { count: 0, resetAt: now + this.windowMs };
      this.windows.set(key, window);
    }
    window.count += 1;
    return window.count <= this.limit
      ? null
      : Math.max(1, Math.ceil((window.resetAt - now) / 1000));
  }

  /** Drops expired windows; if still full, the oldest key goes (memory stays bounded). */
  private sweep(now: number) {
    for (const [key, window] of this.windows) {
      if (window.resetAt <= now) this.windows.delete(key);
    }
    if (this.windows.size >= this.maxKeys) {
      const oldest = this.windows.keys().next().value;
      if (oldest !== undefined) this.windows.delete(oldest);
    }
  }
}

// Mobile networks in India put many customers behind one address, so these are generous.
/** One request per pause while typing. */
export const placeSearchLimiter = new RateLimiter(120, 60_000);
/** Chosen results and pins that came to rest. */
export const placeLookupLimiter = new RateLimiter(60, 60_000);

/** Throws RATE_LIMITED when this browser's IP address asked too often. */
export function limitByIp(limiter: RateLimiter, headers: Headers): void {
  const retryAfter = limiter.hit(browserIp(headers) ?? 'unknown');
  if (retryAfter !== null) {
    throw new ApiError('RATE_LIMITED', {
      message: 'Too many searches. Wait a minute.',
      retryAfter
    });
  }
}
