/**
 * Обёртка аналитики: отправляет кастомные события в Google Analytics 4 (gtag.js).
 *
 * Если счётчик не загружен (NEXT_PUBLIC_GA_ID не задан — локальная разработка,
 * или скрипт заблокирован adblock'ом), track() молча ничего не делает.
 */

type TrackData = Record<string, string | number | boolean | null | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** Отправить кастомное событие в GA4. */
export function track(name: string, data?: TrackData): void {
  if (typeof window === "undefined") return;
  if (typeof window.gtag !== "function") return;
  window.gtag("event", name, data ?? {});
}
