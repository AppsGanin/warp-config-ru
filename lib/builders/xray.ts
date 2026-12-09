import { pickMask } from "@/config/warp-mask";
import { DOH_SERVERS } from "@/config/dns";
import { DIRECT_DOMAINS, PRIVATE_IPS } from "@/config/direct-domains";
import { WARP_CLIENT_IPV4, WARP_MTU, WARP_PUBLIC_KEY } from "@/config/warp";

export interface XrayParams {
  privateKey: string;
  clientIPv6: string;
  host: string;
  port: number;
  ipv6: boolean;
}

/** Full Xray config: local SOCKS/HTTP proxies → WARP via freedom noises. */
export function buildXray(p: XrayParams): string {
  return JSON.stringify({
    dns: {
      // Local DoH bypasses WARP routing; server names bootstrap via the OS resolver.
      servers: DOH_SERVERS.map((url) => url.replace("https://", "https+local://")),
      queryStrategy: p.ipv6 ? "UseIP" : "UseIPv4",
    },
    // Preserve relay IPs returned by DNS; sniffed domains are for routing only.
    inbounds: [
      {
        listen: "127.0.0.1", port: 10808, protocol: "socks",
        settings: { auth: "noauth", udp: true },
        sniffing: { destOverride: ["http", "tls"], enabled: true, routeOnly: true },
        tag: "socks-in",
      },
      {
        listen: "127.0.0.1", port: 10809, protocol: "http", settings: {},
        sniffing: { destOverride: ["http", "tls"], enabled: true, routeOnly: true },
        tag: "http-in",
      },
    ],
    log: { loglevel: "warning" },
    meta: null,
    outbounds: [
      {
        protocol: "wireguard",
        settings: {
          address: p.ipv6
            ? [`${WARP_CLIENT_IPV4}/32`, p.clientIPv6.replace(/\/\d+$/, "") + "/128"]
            : [`${WARP_CLIENT_IPV4}/32`],
          mtu: WARP_MTU,
          domainStrategy: p.ipv6 ? "ForceIP" : "ForceIPv4",
          peers: [{
            allowedIPs: p.ipv6 ? ["0.0.0.0/0", "::/0"] : ["0.0.0.0/0"],
            endpoint: p.host + ":" + p.port,
            publicKey: WARP_PUBLIC_KEY,
          }],
          secretKey: p.privateKey,
        },
        streamSettings: { sockopt: { dialerProxy: "noise-out" } },
        tag: "warp",
      },
      {
        protocol: "freedom",
        settings: {
          domainStrategy: "AsIs",
          noises: [
            { delay: "1-2", packet: pickMask(), type: "hex" },
            ...Array.from({ length: 8 }, () => ({ delay: "1-3", packet: "23-911", type: "rand" })),
          ],
        },
        tag: "noise-out",
      },
      {
        // Resolve intercepted A/AAAA queries with the built-in DoH resolver.
        protocol: "dns",
        settings: {},
        tag: "dns-out",
      },
      { protocol: "freedom", settings: {}, tag: "direct" },
    ],
    remarks: "WARP",
    routing: {
      domainStrategy: "IPIfNonMatch",
      rules: [
        { network: "tcp,udp", outboundTag: "dns-out", port: "53", type: "field" },
        { domain: DIRECT_DOMAINS, outboundTag: "direct", type: "field" },
        { ip: PRIVATE_IPS, outboundTag: "direct", type: "field" },
        { network: "tcp,udp", outboundTag: "warp", type: "field" },
      ],
    },
  }, null, 2) + "\n";
}
