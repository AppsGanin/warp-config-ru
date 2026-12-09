import { NextResponse } from "next/server";
import { generateConfig } from "@/lib/warp";
import { WarpError } from "@/lib/errors";
import { cloudflareCooldown, siteLimiter, COOLDOWN_SECONDS } from "@/lib/guards";
import { clientKey } from "@/lib/throttle";
import { WARP_HOSTS, WARP_PORTS, DEFAULT_HOST_CHOICE, DEFAULT_PORT_CHOICE } from "@/config/endpoints";
import type { ApiErrorCode, ApiResponse, WarpHost, WarpHostChoice, WarpPort, WarpPortChoice } from "@/types";

// Registration calls Cloudflare per request and must never be cached; needs the
// Node runtime for node:crypto key generation.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Registration is allowed up to REGISTRATION_BUDGET_MS (20 s) on top of key
// generation and building; the platform default would cut it off earlier.
export const maxDuration = 30;

/** HTTP status per error code: 429 — a rate limit (Cloudflare's or ours), 504 — no response from it. */
const STATUS: Record<ApiErrorCode, number> = {
  ratelimit: 429,
  throttled: 429,
  cloudflare: 502,
  network: 504,
  config: 500,
  internal: 500,
};

// The response carries a private key: it must never end up in a cache.
const NO_STORE = { "Cache-Control": "no-store" };

/** A 429 with the wait in both the Retry-After header and the body. */
function limited(code: "ratelimit" | "throttled", error: string, retryAfter: number): NextResponse<ApiResponse> {
  return NextResponse.json(
    { success: false, error, code, retryAfter },
    { status: 429, headers: { ...NO_STORE, "Retry-After": String(retryAfter) } },
  );
}

export async function POST(req: Request): Promise<NextResponse<ApiResponse>> {
  const quota = siteLimiter.check(clientKey(req));
  if (!quota.ok) return limited("throttled", "Слишком много запросов", quota.retryAfter);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Некорректный запрос" }, { status: 400, headers: NO_STORE });
  }

  // A JSON null or a bare value is not a request either.
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ success: false, error: "Некорректный запрос" }, { status: 400, headers: NO_STORE });
  }
  const b = body as Record<string, unknown>;

  if (b.format !== "amneziawg" && b.format !== "clash" && b.format !== "xray") {
    return NextResponse.json({ success: false, error: "Неизвестный формат" }, { status: 400, headers: NO_STORE });
  }
  const format = b.format;

  // Anything outside the pool (including "auto" and a missing field) means the auto choice.
  const host: WarpHostChoice = WARP_HOSTS.includes(b.host as WarpHost)
    ? (b.host as WarpHost)
    : DEFAULT_HOST_CHOICE;
  const port: WarpPortChoice = WARP_PORTS.includes(b.port as WarpPort)
    ? (b.port as WarpPort)
    : DEFAULT_PORT_CHOICE;
  // Only an explicit IPv6 choice is passed through — the default (off) comes from generateConfig.
  const ipv6 = typeof b.ipv6 === "boolean" ? b.ipv6 : undefined;

  try {
    const data = await generateConfig({
      format,
      host,
      port,
      ipv6,
    });
    return NextResponse.json({ success: true, data }, { headers: NO_STORE });
  } catch (err) {
    console.error("generate error:", err);
    const code: ApiErrorCode = err instanceof WarpError ? err.code : "internal";
    const error = err instanceof Error ? err.message : "Неизвестная ошибка";
    if (code === "ratelimit") {
      // Retry-After hints the client to back off: the Cloudflare quota is counted per IP.
      return limited("ratelimit", error, cloudflareCooldown.remaining() || COOLDOWN_SECONDS);
    }
    return NextResponse.json({ success: false, error, code }, { status: STATUS[code], headers: NO_STORE });
  }
}
