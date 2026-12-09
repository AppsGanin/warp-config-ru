import type { GenerateRequest, GenerateResult } from "@/types";
import { WARP_IP_POOL, WARP_PORTS } from "@/config/endpoints";
import { generateKeyPair } from "./crypto";
import { registerWarp } from "./cloudflare";
import { WarpError } from "./errors";
import { cloudflareCooldown } from "./guards";
import { buildAmneziaWG } from "./builders/amneziawg";
import { buildClash } from "./builders/clash";
import { buildXray } from "./builders/xray";

// "auto" is just a random pick; spreading out dilutes the risk (when one IP or
// port is blocked, the next generation yields another).
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];

/**
 * Full pipeline: generate keys -> register with Cloudflare WARP -> pick an
 * endpoint -> build the config in the requested format.
 *
 * Any failure collapses into a WarpError with a code: the code sets the
 * user-facing text, the HTTP status and the `reason` in analytics.
 */
export async function generateConfig(req: GenerateRequest): Promise<GenerateResult> {
  // Cloudflare refused a moment ago: do not ask again until the pause is over.
  if (cloudflareCooldown.remaining() > 0) {
    throw new WarpError("ratelimit", "Cloudflare ограничил регистрацию");
  }
  try {
    const result = await buildConfig(req);
    cloudflareCooldown.clear();
    return result;
  } catch (err) {
    if (err instanceof WarpError) {
      if (err.code === "ratelimit") cloudflareCooldown.trip();
      throw err;
    }
    throw new WarpError("config", err instanceof Error ? err.message : "Не получилось собрать конфиг", { cause: err });
  }
}

async function buildConfig(req: GenerateRequest): Promise<GenerateResult> {
  const keyPair = generateKeyPair();
  const reg = await registerWarp(keyPair.publicKey);

  const host = !req.host || req.host === "auto" ? pick(WARP_IP_POOL) : req.host;
  const port = !req.port || req.port === "auto" ? pick(WARP_PORTS) : req.port;
  // v4-only by default: a dead IPv6 path in a client's network causes
  // happy-eyeballs stalls. The user can opt in on the site.
  const ipv6 = req.ipv6 ?? false;

  // The builders take the same shape — only the output format differs.
  const params = { privateKey: keyPair.privateKey, clientIPv6: reg.clientIPv6, host, port, ipv6 };

  let config: string;
  let fileName: string;
  switch (req.format) {
    case "amneziawg":
      config = buildAmneziaWG(params);
      fileName = `warp-awg-${stamp()}.conf`;
      break;
    case "xray":
      config = buildXray(params);
      fileName = `warp-xray-${stamp()}.json`;
      break;
    case "clash":
      config = await buildClash(params);
      fileName = `warp-clash-${stamp()}.yaml`;
      break;
  }

  return {
    config,
    fileName,
    format: req.format,
    meta: {
      format: req.format,
      endpoint: `${host}:${port}`,
      ipv6,
    },
  };
}

function stamp(): string {
  return Math.floor(Math.random() * 9_000_000 + 1_000_000).toString();
}
