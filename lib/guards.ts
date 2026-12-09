import { createCooldown, createRateLimiter } from "./throttle";

/** The site API: one client may generate this often. */
export const siteLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

/** The Telegram bot: per chat. */
export const botLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });

/**
 * Pause after a Cloudflare 429. Retries inside one request already waited it out
 * (see retry.ts), so the next attempts within these seconds would fail the same way.
 */
export const COOLDOWN_SECONDS = 30;
export const cloudflareCooldown = createCooldown(COOLDOWN_SECONDS * 1000);
