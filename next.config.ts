import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/** Host of the Django API / media server, so next/image may optimise its pictures. */
function apiImagePattern() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_CLOUDINARY_URL ?? "");
    return [
      {
        protocol: url.protocol.replace(":", "") as "http" | "https",
        hostname: url.hostname,
        port: url.port,
        pathname: "/**",
      },
    ];
  } catch {
    return [];
  }
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Password-reset and verify links carry secrets in the URL: never leak them via Referer.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Browsers ignore HSTS on plain http, so this is safe to send everywhere in production.
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
  // Content-Security-Policy is set per request in src/proxy.ts (it needs a fresh nonce).
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    // Avoid Next's fixed 7-second upstream fetch timeout for remote media.
    unoptimized: true,
    // The optimiser refuses to fetch from private IPs (localhost) unless told otherwise.
    // Only relax that in development; production images come from a real host.
    dangerouslyAllowLocalIP: !isProd,
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      ...apiImagePattern(),
      { protocol: "http", hostname: "localhost", port: "8000", pathname: "/**" },
      { protocol: "http", hostname: "127.0.0.1", port: "8000", pathname: "/**" },
      { protocol: "http", hostname: "host.docker.internal", port: "8000", pathname: "/**" },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // Old mock page that was removed; the real form is /communities/create.
    return [{ source: "/communities/new", destination: "/communities/create", permanent: true }];
  },
};

export default nextConfig;
