import type { Metadata, Viewport } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, GITHUB_URL, TELEGRAM_URL } from "@/config/site";
import { SITE_URL, isMirrorSite } from "@/lib/site-url";
import "./globals.css";

const sans = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans-ui",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono-code",
  display: "swap",
});

const DEFAULT_TITLE = "Бесплатный VPN на Cloudflare WARP — AmneziaWG, Clash, Xray";

export const metadata: Metadata = (() => {
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: DEFAULT_TITLE,
      template: `%s — ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    keywords: SITE_KEYWORDS,
    applicationName: SITE_NAME,
    category: "utilities",
    creator: SITE_NAME,
    publisher: SITE_NAME,
    openGraph: {
      type: "website",
      locale: "ru_RU",
      siteName: SITE_NAME,
      url: "/",
      title: DEFAULT_TITLE,
      description: SITE_DESCRIPTION,
    },
    twitter: {
      card: "summary_large_image",
      title: DEFAULT_TITLE,
      description: SITE_DESCRIPTION,
    },
    // Резервное зеркало (Netlify) не индексируется: единственный адрес в выдаче —
    // основной домен на Vercel.
    robots: {
      index: !isMirrorSite(),
      follow: true,
      googleBot: {
        index: !isMirrorSite(),
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
    },
  };
})();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
  ],
};

/** Глобальная разметка WebSite; страницы форматов и FAQ добавляют свои блоки. */
function SiteJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: "WARP Config RU — генератор конфигов Cloudflare WARP",
    description: SITE_DESCRIPTION,
    inLanguage: "ru-RU",
    sameAs: [GITHUB_URL, TELEGRAM_URL],
  };
  return (
    <script
      type="application/ld+json"
      // Строка собирается из констант, пользовательских данных здесь нет.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

// Applies the stored / system theme before first paint to avoid a flash.
const THEME_INIT = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":matchMedia("(prefers-color-scheme:dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className={`${sans.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <SiteJsonLd />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        {children}
        {/* GA4 работает на любом хостинге; включается только при заданном NEXT_PUBLIC_GA_ID. */}
        {process.env.NEXT_PUBLIC_GA_ID && <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />}
      </body>
    </html>
  );
}
