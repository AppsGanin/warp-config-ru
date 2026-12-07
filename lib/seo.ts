import type { Metadata } from "next";
import { SITE_NAME } from "@/config/site";
import type { FormatPage } from "@/config/seo-content";

/**
 * Shared OG image (app/opengraph-image.png, 1200×630).
 * Set explicitly: when a page overrides openGraph, the automatically injected
 * image is not inherited.
 */
const OG_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630 };

/**
 * Metadata of a content page: title from the layout template, its own
 * canonical, the full OpenGraph set and the Twitter Card.
 */
export function pageMetadata({
  title,
  description,
  path,
  imageAlt,
}: {
  title: string;
  description: string;
  /** Path relative to the root, also the canonical. */
  path: string;
  imageAlt: string;
}): Metadata {
  const fullTitle = `${title} — ${SITE_NAME}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "ru_RU",
      siteName: SITE_NAME,
      url: path,
      title: fullTitle,
      description,
      images: [{ ...OG_IMAGE, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
  };
}

/** Metadata of a format page: /amneziawg, /clash, /xray. */
export function formatMetadata(page: FormatPage): Metadata {
  return pageMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: `/${page.slug}`,
    imageAlt: `${page.label} конфиг для Cloudflare WARP`,
  });
}
