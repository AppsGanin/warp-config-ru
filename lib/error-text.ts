import type { ApiErrorCode } from "@/types";

/**
 * User-facing error text. The raw Cloudflare message (a Russian string carrying
 * the HTTP status) stays in the response's `error` for logs and analytics.
 */
const TEXTS: Record<ApiErrorCode, string> = {
  ratelimit: "Cloudflare временно ограничил генерацию.",
  throttled: "Слишком много запросов с вашего адреса.",
  cloudflare: "Cloudflare не выдал конфиг. Попробуйте ещё раз.",
  network: "Сервер не смог связаться с Cloudflare. Попробуйте ещё раз.",
  config: "Не получилось собрать конфиг. Попробуйте ещё раз.",
  internal: "Не получилось собрать конфиг. Попробуйте ещё раз.",
};

/** Text by code; an unknown code falls back to the original server message. */
export function errorText(code: ApiErrorCode | undefined, fallback: string): string {
  return code ? TEXTS[code] : fallback;
}

/** Adds the wait to the text of a 429-type error (for places without a live countdown). */
export function withRetry(text: string, retryAfter: number | undefined): string {
  return retryAfter ? `${text} Повторите через ${retryAfter} с.` : text;
}
