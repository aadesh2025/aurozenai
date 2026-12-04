import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const PUBLIC_CRAWLER_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  "Googlebot",
  "Google-Extended",
  "PerplexityBot",
  "Perplexity-User",
  "Bingbot",
] as const;

// These paths are not public content. robots.txt is advisory; protect private routes in the app.
const NON_PUBLIC_PATHS = [
  "/api/",
  "/account",
  "/admin",
  "/auth",
  "/dashboard",
  "/internal",
  "/login",
  "/private",
  "/sign-in",
  "/signin",
];

const publicCrawlerRules = {
  allow: "/",
  disallow: NON_PUBLIC_PATHS,
};

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...PUBLIC_CRAWLER_AGENTS.map((userAgent) => ({
        userAgent,
        ...publicCrawlerRules,
      })),
      { userAgent: "*", ...publicCrawlerRules },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
