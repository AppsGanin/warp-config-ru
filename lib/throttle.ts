/**
 * In-memory request guards.
 *
 * Every generation registers a key with Cloudflare, and the quota is counted per
 * IP of the serverless platform — shared by all visitors. These guards keep one
 * client from burning it and stop us from hammering Cloudflare while it says no.
 *
 * State lives in one function instance: it is not shared between instances and
 * resets on a cold start. That makes it a best-effort brake, not a hard limit.
 * Every function takes `now` so tests do not have to wait.
 */

export interface LimitResult {
  ok: boolean;
  /** Seconds until the next request is allowed; 0 when allowed. */
  retryAfter: number;
}

export interface RateLimiter {
  check(key: string, now?: number): LimitResult;
}

/** Sliding window: at most `limit` requests per `windowMs` for each key. */
export function createRateLimiter(opts: { limit: number; windowMs: number; maxKeys?: number }): RateLimiter {
  const { limit, windowMs, maxKeys = 5_000 } = opts;
  const hits = new Map<string, number[]>();

  function prune(now: number): void {
    for (const [key, times] of hits) {
      if (times[times.length - 1] <= now - windowMs) hits.delete(key);
    }
    // Still over the cap (a flood of distinct keys): drop the oldest keys.
    for (const key of hits.keys()) {
      if (hits.size <= maxKeys) break;
      hits.delete(key);
    }
  }

  return {
    check(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return { ok: false, retryAfter: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)) };
      }
      recent.push(now);
      // Re-insert so the Map keeps the most recently active keys last.
      hits.delete(key);
      hits.set(key, recent);
      if (hits.size > maxKeys) prune(now);
      return { ok: true, retryAfter: 0 };
    },
  };
}

export interface Cooldown {
  /** Starts the pause. */
  trip(now?: number): void;
  /** Ends the pause early (a request went through). */
  clear(): void;
  /** Seconds left in the pause; 0 when there is none. */
  remaining(now?: number): number;
}

/** A pause after Cloudflare answered 429: while it lasts we do not call it again. */
export function createCooldown(durationMs: number): Cooldown {
  let until = 0;
  return {
    trip(now = Date.now()) {
      until = now + durationMs;
    },
    clear() {
      until = 0;
    },
    remaining(now = Date.now()) {
      return until > now ? Math.ceil((until - now) / 1000) : 0;
    },
  };
}

/** The client address as the platform reports it; one shared bucket if there is none. */
export function clientKey(req: Request): string {
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("x-nf-client-connection-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
