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

export const GITHUB_URL = "https://github.com/AppsGanin/warp-config-ru";
export const TELEGRAM_URL = "https://t.me/warpgenrubot";

/** Navigation over content pages — used in the header and the footer. */
export const NAV_LINKS: readonly { href: string; label: string }[] = [
  { href: "/amneziawg", label: "AmneziaWG" },
  { href: "/clash", label: "Clash" },
  { href: "/xray", label: "Xray" },
  { href: "/faq", label: "Вопросы" },
];
