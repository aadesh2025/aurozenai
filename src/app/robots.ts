import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Search crawlers may access public content; API routes are not public pages.
// Model-training crawlers are opted out independently from search indexing bots.
const searchCrawlerRules = {
  allow: "/",
  disallow: "/api/",
} as const;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "Googlebot", ...searchCrawlerRules },
      { userAgent: "Bingbot", ...searchCrawlerRules },
      { userAgent: "OAI-SearchBot", ...searchCrawlerRules },
      { userAgent: "Claude-SearchBot", ...searchCrawlerRules },
      { userAgent: "PerplexityBot", ...searchCrawlerRules },
      { userAgent: "GPTBot", disallow: "/" },
      { userAgent: "ClaudeBot", disallow: "/" },
      { userAgent: "*", ...searchCrawlerRules },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
