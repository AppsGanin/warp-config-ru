import { DOH_SERVERS } from "@/config/dns";
import { DIRECT_DOMAINS, PRIVATE_IPS } from "@/config/direct-domains";

export interface XrayParams {
  privateKey: string;
  clientIPv6: string;
  host: string;
  port: number;
  ipv6: boolean;
}

// Noise sequence for the WARP transport; no account keys.
const NOISE_PACKET = "ce0000000101a400004056160e0ac66b428015297d5e103316b68a89058b61bd795b8cdfd9e6f10e28626e7a4cdf5439f6f67a3b29b4a72361b99cd77343bcb2de18370bdb40b930b3720f46ac48c1833eea55caf480f801f7cbf2694c9860cb6b";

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
          address: p.ipv6 ? ["172.16.0.2/32", p.clientIPv6.replace(/\/\d+$/, "") + "/128"] : ["172.16.0.2/32"],
          mtu: 1280,
          domainStrategy: p.ipv6 ? "ForceIP" : "ForceIPv4",
          peers: [{
            allowedIPs: p.ipv6 ? ["0.0.0.0/0", "::/0"] : ["0.0.0.0/0"],
            endpoint: p.host + ":" + p.port,
            publicKey: "bmXOC+F1FxEMF9dyiK2H5/1SUtzH0JuVo51h2wPfgyo=",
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
            { delay: "1-2", packet: NOISE_PACKET, type: "hex" },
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
