import { NextResponse } from "next/server";
import { generateConfig } from "@/lib/warp";
import { WarpError } from "@/lib/errors";
import { WARP_HOSTS, WARP_PORTS, DEFAULT_HOST_CHOICE, DEFAULT_PORT_CHOICE } from "@/config/endpoints";
import type { ApiErrorCode, ApiResponse, WarpHost, WarpHostChoice, WarpPort, WarpPortChoice } from "@/types";

// Registration calls Cloudflare per request and must never be cached; needs the
// Node runtime for node:crypto key generation.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** HTTP status per error code: 429 — Cloudflare rate limit, 504 — no response from it. */
const STATUS: Record<ApiErrorCode, number> = {
  ratelimit: 429,
  cloudflare: 502,
  network: 504,
  config: 500,
  internal: 500,
};

export async function POST(req: Request): Promise<NextResponse<ApiResponse>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Некорректный запрос" }, { status: 400 });
  }

  const b = body as Record<string, unknown>;

  if (b.format !== "amneziawg" && b.format !== "clash" && b.format !== "xray") {
    return NextResponse.json({ success: false, error: "Неизвестный формат" }, { status: 400 });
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
    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("generate error:", err);
    const code: ApiErrorCode = err instanceof WarpError ? err.code : "internal";
    const error = err instanceof Error ? err.message : "Неизвестная ошибка";
    // Retry-After hints the client to back off: the Cloudflare quota is counted
    // per IP and recovers within minutes.
    const headers = code === "ratelimit" ? { "Retry-After": "60" } : undefined;
    return NextResponse.json({ success: false, error, code }, { status: STATUS[code], headers });
  }
}
