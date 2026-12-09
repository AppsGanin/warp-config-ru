const isProd = process.env.NODE_ENV === "production";

// Google Analytics (enabled by NEXT_PUBLIC_GA_ID) is the only third-party code.
// Next itself needs inline scripts and styles (hydration data, the theme init),
// so there is no nonce-less way to drop 'unsafe-inline'. Development also needs
// eval for hot reload, which is why CSP is applied to production only.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com",
  "font-src 'self'",
  "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ...(isProd ? [{ key: "Content-Security-Policy", value: CSP }] : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The /api/generate route reads config/templates/*.yaml at runtime via fs.
  // Force-include them in the function bundle so they ship on Netlify/Vercel.
  outputFileTracingIncludes: {
    "/api/generate": ["./config/templates/*.yaml"],
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
