import type { MetadataRoute } from "next";
import { CONTENT_UPDATED } from "@/config/site";
import { SITE_URL } from "@/lib/site-url";

/** Content pages of the site. Ordered from the home page to nested ones. */
const PAGES: readonly { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/amneziawg", priority: 0.9 },
  { path: "/clash", priority: 0.9 },
  { path: "/xray", priority: 0.9 },
  { path: "/faq", priority: 0.7 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(({ path, priority }) => ({
    url: new URL(path, SITE_URL).toString(),
    lastModified: CONTENT_UPDATED,
    priority,
  }));
}
