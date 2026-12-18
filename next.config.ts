import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  poweredByHeader: false,
  // Embedded Postgres used only for local development and tests.
  serverExternalPackages: ["@electric-sql/pglite"],
  async headers() {
    const isDev = process.env.NODE_ENV === "development";
    const contentSecurityPolicy = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
      "frame-src 'self' https://cal.com https://*.cal.com https://www.youtube-nocookie.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      ...(!isDev ? ["upgrade-insecure-requests"] : []),
    ].join("; ");

    return [{
      source: "/:path*",
      headers: [
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
      ],
    }];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Insights cover images stored in Vercel Blob (only the insights/ folder).
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/insights/**" }],
  },
  async rewrites() {
    return [
      // Plain Markdown copy of each article for AI tools: /blog/<slug>.md
      { source: "/blog/:slug([a-z0-9-]+).md", destination: "/blog/:slug/md" },
    ];
  },
  async redirects() {
    return [
      // One canonical host. Vercel also redirects www, but this keeps the rule in code.
      { source: "/:path*", has: [{ type: "host", value: "www.aurozenai.com" }], destination: "https://aurozenai.com/:path*", permanent: true },
      { source: "/legal/terms", destination: "/legal/terms-of-use", permanent: true },
      { source: "/accessibility", destination: "/legal/accessibility", permanent: true },
      { source: "/partners/apply", destination: "/book/business-partnership", permanent: false },
      { source: "/products/botforge", destination: "/products/vicero", permanent: true },
      // The blog used to live at /insights. Keep every old link (and its search ranking) working.
      { source: "/insights", destination: "/blog", permanent: true },
      { source: "/insights/:path*", destination: "/blog/:path*", permanent: true },
    ];
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
