import type { ApiErrorCode } from "@/types";

/**
 * User-facing error text. The raw Cloudflare message (a Russian string carrying
 * the HTTP status) stays in the response's `error` for logs and analytics.
 */
const TEXTS: Record<ApiErrorCode, string> = {
  ratelimit: "Cloudflare временно ограничил генерацию, попробуйте через минуту.",
  cloudflare: "Cloudflare не выдал конфиг. Попробуйте ещё раз.",
  network: "Сервер не смог связаться с Cloudflare. Попробуйте ещё раз.",
  config: "Не получилось собрать конфиг. Попробуйте ещё раз.",
  internal: "Не получилось собрать конфиг. Попробуйте ещё раз.",
};

/** Text by code; an unknown code falls back to the original server message. */
export function errorText(code: ApiErrorCode | undefined, fallback: string): string {
  return code ? TEXTS[code] : fallback;
}
