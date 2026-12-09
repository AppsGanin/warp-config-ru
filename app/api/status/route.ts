import { NextResponse } from "next/server";
import { cloudflareCooldown } from "@/lib/guards";
import type { StatusResponse } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Whether generation is paused by a Cloudflare limit; the site shows a notice and a countdown. */
export function GET(): NextResponse<StatusResponse> {
  const retryAfter = cloudflareCooldown.remaining();
  return NextResponse.json(
    { limited: retryAfter > 0, retryAfter },
    { headers: { "Cache-Control": "no-store" } },
  );
}
