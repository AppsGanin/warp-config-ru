/** UDP ports Cloudflare WARP is known to accept. */
export const WARP_PORTS = [4500, 2408, 500, 1701] as const;
export type WarpPort = (typeof WARP_PORTS)[number];
/** Выбор порта: конкретный или «Авто» — случайный из WARP_PORTS. */
export type WarpPortChoice = WarpPort | "auto";
export const DEFAULT_PORT_CHOICE: WarpPortChoice = "auto";

/**
 * Эндпоинты WARP: официальный хостнейм + anycast-IP из разных /24 — если один
 * диапазон режут у провайдера, работают другие. «Авто» выбирает случайный IP из пула.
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

/** В режиме «Авто» выбираем только IP, без хостнейма. */
export const WARP_IP_POOL = WARP_HOSTS.filter((host) => /^[\d.]+$/.test(host));
