import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy.
 * - Scripts: Next.js and our pre-paint script are inline, so 'unsafe-inline' is needed (a per-request nonce would force every
 *   page to render dynamically and defeat cacheComponents). Third-party script hosts are limited to the live chats.
 * - Both live chats are allowed, because the system admin can switch between them without a redeploy (/admin/system).
 *   tawk.to hosts: https://help.tawk.to/article/why-are-images-not-showing-up-in-the-widget
 *   Smartsupp hosts: https://help.smartsupp.com/en/articles/12647653 (CSP v2)
 * - Cover images are served from our own /media route; fonts are self-hosted by next/font.
 * - Development additionally needs 'unsafe-eval' and websockets for hot reload.
 */
const tawk = "https://*.tawk.to";
const tawkWs = "wss://*.tawk.to";
const smartsupp = ["https://*.smartsupp.com", "https://*.smartsuppchat.com", "https://*.smartsuppcdn.com"].join(" ");
const smartsuppWs = "wss://*.smartsupp.com";
const smartsuppCdn = "https://*.smartsuppcdn.com";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}${tawk} https://cdn.jsdelivr.net ${smartsupp}`,
  `style-src 'self' 'unsafe-inline' ${tawk} https://fonts.googleapis.com https://cdn.jsdelivr.net ${smartsuppCdn}`,
  // The chat widgets show agent photos and visitor uploads from several hosts, so images may come from any https origin.
  "img-src 'self' data: blob: https:",
  `font-src 'self' data: ${tawk} https://fonts.gstatic.com ${smartsuppCdn}`,
  `media-src 'self' ${smartsuppCdn}`,
  `connect-src 'self' ${tawk} ${tawkWs} ${smartsuppWs} ${smartsupp}${isDev ? " ws: http://localhost:*" : ""}`,
  `frame-src ${tawk} ${smartsupp}`,
  "object-src 'none'",
  "base-uri 'self'",
  `form-action 'self' ${tawk}`,
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// Report-only logs violations in the browser console without blocking anything. Set CSP_ENFORCE=1 once the console is clean.
const cspHeader = process.env.CSP_ENFORCE === "1" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only";

const securityHeaders = [
  { key: cspHeader, value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // HSTS only makes sense over https; browsers ignore it on http, and we do not want it cached for localhost.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  /* config options here */
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Admin screens and chat/auth APIs must never be stored by browsers or shared caches.
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source: "/api/chat/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
