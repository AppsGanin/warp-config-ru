import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { GoogleAnalytics } from "@next/third-parties/google";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, GITHUB_URL, TELEGRAM_URL } from "@/config/site";
import { SITE_URL, isMirrorSite } from "@/lib/site-url";
import "./globals.css";

// Fonts are self-hosted (assets/fonts): the build does not depend on Google Fonts
// being reachable, and visitors do not contact Google for them. Both are
// variable fonts, so one file covers every weight.
const sans = localFont({
  src: "../assets/fonts/Manrope-latin-cyrillic.woff2",
  weight: "200 800",
  variable: "--font-sans-ui",
  display: "swap",
});

const jetbrains = localFont({
  src: "../assets/fonts/JetBrainsMono-latin.woff2",
  weight: "400 800",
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
    // The backup mirror (Netlify) is not indexed: the only address in search
    // results is the main domain on Vercel.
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

/** Site-wide WebSite markup; format pages and FAQ add their own blocks. */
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
      // The string is built from constants; there is no user input here.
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
        {/* GA4 works on any host; enabled only when NEXT_PUBLIC_GA_ID is set. */}
        {process.env.NEXT_PUBLIC_GA_ID && <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />}
      </body>
    </html>
  );
}
