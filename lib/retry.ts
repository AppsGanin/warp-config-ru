/**
 * fetch with retries for an external API.
 *
 * Cloudflare rate-limits WARP key registration by the sender's IP, and on a
 * serverless platform that address is shared by all tenants, so 429s arrive in
 * bursts. Such a response should not become a user-facing error: we retry only
 * 429 and network failures, with exponential backoff, jitter and an overall
 * time budget so the worst case does not stretch into minutes.
 */
import { setTimeout as sleep } from "node:timers/promises";

export interface RetryPolicy {
  /** Total attempts, including the first one. */
  attempts?: number;
  /** Total budget for attempts and pauses, ms. */
  budgetMs?: number;
  /** Timeout of a single request, ms. */
  attemptTimeoutMs?: number;
  /** Pause before the second request, ms; doubles after that. */
  baseDelayMs?: number;
  /** Cap on a single pause, ms. */
  maxDelayMs?: number;
  /**
   * The longest Retry-After worth waiting out, ms. On 429 Cloudflare asks for
   * tens of seconds — we do not have that much, and retrying before the deadline
   * is pointless: the quota is per IP and will not clear within seconds.
   */
  retryAfterCapMs?: number;
}

export const RETRY_DEFAULTS = {
  attempts: 3,
  budgetMs: 12_000,
  attemptTimeoutMs: 6_000,
  baseDelayMs: 400,
  maxDelayMs: 3_000,
  retryAfterCapMs: 6_000,
} as const;

/**
 * Exponential backoff with jitter: 50–100 % of the nominal step. The jitter
 * spreads out simultaneous retries so they do not hit Cloudflare in a volley.
 */
export function backoffMs(
  attempt: number,
  policy: RetryPolicy = {},
  random: () => number = Math.random,
): number {
  const p = { ...RETRY_DEFAULTS, ...policy };
  const nominal = Math.min(p.maxDelayMs, p.baseDelayMs * 2 ** Math.max(0, attempt - 1));
  return Math.round(nominal * (0.5 + random() * 0.5));
}

/** Retry-After in milliseconds (numeric form) or null. */
export function retryAfterMs(res: Response): number | null {
  const raw = res.headers.get("retry-after");
  if (raw === null) return null;
  const seconds = Number(raw);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : null;
}

/** The pause, only if it does not overrun the deadline. */
async function pause(ms: number, deadline: number): Promise<boolean> {
  if (ms >= deadline - Date.now()) return false;
  await sleep(ms);
  return true;
}

/**
 * Retries the request on 429 and network errors. Once attempts or the budget are
 * exhausted, returns the last 429 (the caller parses it) or the last network
 * error.
 */
export async function fetchWithRetry(
  input: string,
  init: RequestInit = {},
  policy: RetryPolicy = {},
): Promise<Response> {
  const p = { ...RETRY_DEFAULTS, ...policy };
  const deadline = Date.now() + p.budgetMs;
  let lastResponse: Response | null = null;
  let lastError: unknown;

  for (let attempt = 1; attempt <= p.attempts; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;

    let res: Response;
    try {
      res = await fetch(input, {
        ...init,
        signal: AbortSignal.timeout(Math.min(p.attemptTimeoutMs, remaining)),
      });
    } catch (err) {
      lastError = err;
      if (attempt === p.attempts) throw err;
      if (!(await pause(backoffMs(attempt, p), deadline))) throw err;
      continue;
    }

    if (res.status !== 429) return res;

    lastResponse = res;
    if (attempt === p.attempts) return res;

    const asked = retryAfterMs(res);
    // The server named a longer wait than we can afford: retrying earlier is
    // useless and extra requests would only extend the block.
    if (asked !== null && asked > p.retryAfterCapMs) return res;

    if (!(await pause(asked ?? backoffMs(attempt, p), deadline))) return res;
  }

  if (lastResponse) return lastResponse;
  throw lastError ?? new Error("Повтор запроса не дал результата");
}
