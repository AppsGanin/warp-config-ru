import { pickMask } from "@/config/warp-mask";
import { DNS_SERVERS } from "@/config/dns";

const MTU = 1280;

// WARP constants that are the same for every registration: the Cloudflare peer's
// global public key and the interface address. The same values are hardcoded in
// config/templates/clash.yaml.
const WARP_PUBLIC_KEY = "bmXOC+F1FxEMF9dyiK2H5/1SUtzH0JuVo51h2wPfgyo=";
const CLIENT_IPV4 = "172.16.0.2";

export interface AmneziaWGParams {
  privateKey: string;
  clientIPv6: string;
  host: string;
  port: number;
  ipv6: boolean;
}

/**
 * Builds an AmneziaWG 1.5 (.conf) config for Cloudflare WARP. WARP is a standard
 * WireGuard server, so headers (H1–H4) and padding (S1/S2) stay at standard
 * values — only the junk (Jc) and I1 signature survive against it.
 */
export function buildAmneziaWG(p: AmneziaWGParams): string {
  const dns = DNS_SERVERS.join(", ");
  const address = p.ipv6 ? `${CLIENT_IPV4}, ${p.clientIPv6}` : CLIENT_IPV4;
  const allowedIPs = p.ipv6 ? "0.0.0.0/0, ::/0" : "0.0.0.0/0";

  const iface = [
    "[Interface]",
    `PrivateKey = ${p.privateKey}`,
    `Address = ${address}`,
    `DNS = ${dns}`,
    `MTU = ${MTU}`,
    "S1 = 0",
    "S2 = 0",
    "Jc = 4",
    "Jmin = 40",
    "Jmax = 70",
    "H1 = 1",
    "H2 = 2",
    "H3 = 3",
    "H4 = 4",
    `I1 = <b 0x${pickMask()}>`,
  ].join("\n");

  const peer = [
    "[Peer]",
    `PublicKey = ${WARP_PUBLIC_KEY}`,
    `AllowedIPs = ${allowedIPs}`,
    `Endpoint = ${p.host}:${p.port}`,
    "PersistentKeepalive = 25",
  ].join("\n");

  return `${iface}\n\n${peer}\n`;
}
