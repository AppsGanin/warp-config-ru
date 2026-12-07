import type { MetadataRoute } from "next";
import { SITE_URL, isMirrorSite } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const mirror = isMirrorSite();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // The generator is a POST-only API, there is nothing to index there.
        disallow: ["/api/"],
      },
    ],
    // Only the main domain serves the sitemap: the backup mirror is excluded
    // from indexing via meta robots and must not hint its URL to crawlers.
    sitemap: mirror ? undefined : new URL("/sitemap.xml", SITE_URL).toString(),
    host: SITE_URL,
  };
}
