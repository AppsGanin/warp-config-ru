/** General site settings: brand, descriptions, external links. */

export const SITE_NAME = "WARP Config RU";

export const SITE_DESCRIPTION =
  "Бесплатный VPN на Cloudflare WARP без регистрации и подписки: конфиги AmneziaWG, Clash и Xray за пару секунд плюс инструкция для всех ОС.";

/** Target queries the home page and format pages are marked up for. */
export const SITE_KEYWORDS = [
  "warp конфиг",
  "cloudflare warp конфиг",
  "amneziawg конфиг",
  "clash конфиг",
  "xray конфиг",
  "warp генератор",
  "обход блокировок",
  "бесплатный vpn",
  "впн бесплатно",
  "бесплатный впн без регистрации",
  "бесплатный vpn без подписки",
  "бесплатный vpn конфиг",
];

/**
 * Date of the last change to the page copy or the connection guides (ISO,
 * YYYY-MM-DD), reported as `lastModified` in the sitemap. Bump it when the
 * text on the pages changes — not on every deploy, or crawlers learn to ignore it.
 */
export const CONTENT_UPDATED = "2026-12-07";

export const GITHUB_URL = "https://github.com/AppsGanin/warp-config-ru";
export const TELEGRAM_URL = "https://t.me/warpgenrubot";

/** Navigation over content pages — used in the header and the footer. */
export const NAV_LINKS: readonly { href: string; label: string }[] = [
  { href: "/amneziawg", label: "AmneziaWG" },
  { href: "/clash", label: "Clash" },
  { href: "/xray", label: "Xray" },
  { href: "/faq", label: "Вопросы" },
];
