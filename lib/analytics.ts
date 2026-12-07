/**
 * Analytics wrapper: sends custom events to Google Analytics 4 (gtag.js).
 *
 * If the counter is not loaded (NEXT_PUBLIC_GA_ID is unset — local development,
 * or the script is blocked by an adblocker), track() silently does nothing.
 */

type TrackData = Record<string, string | number | boolean | null | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** Send a custom event to GA4. */
export function track(name: string, data?: TrackData): void {
  if (typeof window === "undefined") return;
  if (typeof window.gtag !== "function") return;
  window.gtag("event", name, data ?? {});
}
