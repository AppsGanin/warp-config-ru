/**
 * Canonical site address.
 *
 * Next injects localhost into canonical, og:url, og:image and sitemap when the
 * address is missing, so we take the first known one:
 * 1. VERCEL_PROJECT_PRODUCTION_URL — the Vercel production domain (no protocol);
 * 2. URL — the main site address on Netlify;
 * 3. NEXT_PUBLIC_SITE_URL — manual override (own domain, previews);
 * 4. localhost — only when no variable is set, that is next dev.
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
 * The backup mirror (Netlify) is excluded from indexing so it does not compete
 * with the main domain in search results.
 */
export function isMirrorSite(): boolean {
  return Boolean(process.env.URL) && !process.env.VERCEL;
}
