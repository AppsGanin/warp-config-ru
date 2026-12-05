/** Общие настройки сайта: бренд, описания, внешние ссылки. */

export const SITE_NAME = "WARP Config RU";

export const SITE_DESCRIPTION =
  "Бесплатный VPN на Cloudflare WARP без регистрации и подписки: конфиги AmneziaWG, Clash и Xray за пару секунд плюс инструкция для всех ОС.";

/** Ключевые запросы, под которые размечена главная и страницы форматов. */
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

/** Навигация по контентным страницам — используется в шапке и подвале. */
export const NAV_LINKS: readonly { href: string; label: string }[] = [
  { href: "/amneziawg", label: "AmneziaWG" },
  { href: "/clash", label: "Clash" },
  { href: "/xray", label: "Xray" },
  { href: "/faq", label: "Вопросы" },
];
