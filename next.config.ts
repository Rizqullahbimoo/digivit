import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Impor daftar tamu (.xlsx/.csv) maks 5 MB lewat server action.
    serverActions: { bodySizeLimit: "6mb" },
  },
  serverExternalPackages: ["exceljs", "@react-pdf/renderer"],
  async headers() {
    return [
      {
        // Service worker halaman usher: jangan di-cache agar pembaruan langsung terpakai.
        source: "/usher-sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
      {
        // Halaman usher & walk-in tidak boleh di-frame atau diindeks.
        source: "/:area(u|w)/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
