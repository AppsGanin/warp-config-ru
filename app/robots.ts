import type { MetadataRoute } from "next";
import { SITE_URL, isMirrorSite } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const mirror = isMirrorSite();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Генератор — POST-only API, индексировать там нечего.
        disallow: ["/api/"],
      },
    ],
    // Карту сайта отдаёт только основной домен: резервное зеркало закрыто
    // от индексации через meta robots и не должно подсказывать краулеру URL.
    sitemap: mirror ? undefined : new URL("/sitemap.xml", SITE_URL).toString(),
    host: SITE_URL,
  };
}
