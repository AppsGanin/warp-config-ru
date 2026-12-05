/**
 * Канонический адрес сайта.
 *
 * Next подставляет localhost в canonical, og:url, og:image и sitemap, если
 * адреса нет, поэтому берём первый известный:
 * 1. VERCEL_PROJECT_PRODUCTION_URL — продакшн-домен Vercel (без протокола);
 * 2. URL — основной адрес сайта на Netlify;
 * 3. NEXT_PUBLIC_SITE_URL — ручное переопределение (свой домен, превью);
 * 4. localhost — только когда не задана ни одна переменная, то есть next dev.
 */
function withProtocol(value: string): string {
  const url = value.trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

export const SITE_URL = withProtocol(
  process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000",
);

/**
 * Резервное зеркало (Netlify) закрыто от индексации, чтобы не конкурировать
 * с основным доменом в выдаче.
 */
export function isMirrorSite(): boolean {
  return Boolean(process.env.URL) && !process.env.VERCEL;
}
