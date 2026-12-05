import type { Metadata } from "next";
import { SITE_NAME } from "@/config/site";
import type { FormatPage } from "@/config/seo-content";

/**
 * Общая OG-картинка (app/opengraph-image.png, 1200×630).
 * Задаём её явно: если страница переопределяет openGraph, автоматически
 * подставленное изображение не наследуется.
 */
const OG_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630 };

/**
 * Метаданные контентной страницы: заголовок по шаблону из layout, свой
 * canonical, полный набор OpenGraph и Twitter Card.
 */
export function pageMetadata({
  title,
  description,
  path,
  imageAlt,
}: {
  title: string;
  description: string;
  /** Путь относительно корня, он же canonical. */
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

/** Метаданные страницы формата: /amneziawg, /clash, /xray. */
export function formatMetadata(page: FormatPage): Metadata {
  return pageMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: `/${page.slug}`,
    imageAlt: `${page.label} конфиг для Cloudflare WARP`,
  });
}
