import type { NextConfig } from "next";

const API = process.env.ATLAS_API_URL ?? "http://127.0.0.1:8000";
const dev = process.env.NODE_ENV !== "production";

// MapLibre may use blob workers, which are allowed narrowly.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "child-src blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const config: NextConfig = {
  transpilePackages: ["@atlas/ui", "@atlas/visualizations", "@atlas/types"],
  poweredByHeader: false,
  async rewrites() {
    return {
      beforeFiles: [
        // The stable sector entry serves the same application: /sectors/transportation-systems/freight is /freight.
        { source: "/sectors/transportation-systems", destination: "/" },
        { source: "/sectors/transportation-systems/:path*", destination: "/:path*" },
      ],
      afterFiles: [{ source: "/api/:path*", destination: `${API}/api/:path*` }],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Private areas must never be indexed or cached by shared caches.
      { source: "/(assessment|account|admin)/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/(assessment|account|admin)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/sectors/transportation-systems/(assessment|account|admin)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default config;
