export type ConfigFormat = "amneziawg" | "clash" | "xray";

import type { WarpHostChoice, WarpPortChoice } from "@/config/endpoints";
export type { WarpHost, WarpHostChoice, WarpPort, WarpPortChoice } from "@/config/endpoints";

export interface GenerateRequest {
  format: ConfigFormat;
  /** Конкретный хост или «auto» (случайный IP из пула). */
  host?: WarpHostChoice;
  /** Конкретный порт или «auto» (случайный из пула). */
  port?: WarpPortChoice;
  /** Include IPv6. Default off (v4-only); opt in on the site. */
  ipv6?: boolean;
}

/** Diagnostics surfaced in the result modal and stored in history. */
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

export type ApiResponse =
  | { success: true; data: GenerateResult }
  | { success: false; error: string };
