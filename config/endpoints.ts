/** UDP ports Cloudflare WARP is known to accept. */
export const WARP_PORTS = [4500, 2408, 500, 1701] as const;
export type WarpPort = (typeof WARP_PORTS)[number];
/** Port choice: a concrete one or "auto" — random from WARP_PORTS. */
export type WarpPortChoice = WarpPort | "auto";
export const DEFAULT_PORT_CHOICE: WarpPortChoice = "auto";

/**
 * WARP endpoints: the official hostname plus anycast IPs from different /24s — if a
 * provider blocks one range, the others keep working. "auto" picks a random IP from the pool.
 */
export const WARP_HOSTS = [
  "engage.cloudflareclient.com",
  "162.159.192.1",
  "162.159.192.2",
  "162.159.195.1",
  "162.159.195.2",
  "188.114.96.1",
] as const;
export type WarpHost = (typeof WARP_HOSTS)[number];
export type WarpHostChoice = WarpHost | "auto";
export const DEFAULT_HOST_CHOICE: WarpHostChoice = "auto";

/** In "auto" mode we pick an IP only, without the hostname. */
export const WARP_IP_POOL = WARP_HOSTS.filter((host) => /^[\d.]+$/.test(host));
