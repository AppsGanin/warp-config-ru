export type ConfigFormat = "amneziawg" | "clash" | "xray";

import type { WarpHostChoice, WarpPortChoice } from "@/config/endpoints";
export type { WarpHost, WarpHostChoice, WarpPort, WarpPortChoice } from "@/config/endpoints";

export interface GenerateRequest {
  format: ConfigFormat;
  /** A concrete host or "auto" (random IP from the pool). */
  host?: WarpHostChoice;
  /** A concrete port or "auto" (random from the pool). */
  port?: WarpPortChoice;
  /** Include IPv6. Default off (v4-only); opt in on the site. */
  ipv6?: boolean;
}

/** Diagnostics surfaced in the result modal. */
export interface ConfigMeta {
  format: ConfigFormat;
  /** host:port that landed in the config. */
  endpoint?: string;
  ipv6?: boolean;
}

export interface GenerateResult {
  config: string;
  fileName: string;
  format: ConfigFormat;
  meta: ConfigMeta;
}

/**
 * Generation error code. The client uses it to pick the user-facing text, and
 * analytics uses it as the `reason` value in the generate_error event.
 */
export type ApiErrorCode = "ratelimit" | "cloudflare" | "network" | "config" | "internal";

export type ApiResponse =
  | { success: true; data: GenerateResult }
  | { success: false; error: string; code?: ApiErrorCode };
