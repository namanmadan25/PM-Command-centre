import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts"],
  },
  serverExternalPackages: [
    "@google-cloud/bigquery",
    "google-auth-library",
    "google-gax",
    "protobufjs",
    "gcp-metadata",
    "gaxios",
  ],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.reddit.com" },
      { protocol: "https", hostname: "**.redd.it" },
      { protocol: "https", hostname: "**.ytimg.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7, // 1 week
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options",  value: "nosniff" },
          { key: "X-Frame-Options",         value: "SAMEORIGIN" },
          { key: "X-XSS-Protection",        value: "1; mode=block" },
          { key: "Referrer-Policy",         value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy",      value: "geolocation=(), microphone=(), camera=()" },
        ],
      },
      {
        // API routes: no caching by default, no framing
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
        ],
      },
    ];
  },
  webpack(config, { isServer }) {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        "fs": false,
        "net": false,
        "tls": false,
        "child_process": false,
        "dns": false,
        "http2": false,
        "stream": false,
        "crypto": false,
      };
    }
    return config;
  },
};

export default nextConfig;
