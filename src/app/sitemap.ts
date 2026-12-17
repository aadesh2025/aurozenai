import type { MetadataRoute } from "next";
import { SITE, NAV } from "@/lib/site";
import { ROLES } from "@/lib/partners";
import { INDUSTRIES, PROJECTS } from "@/lib/content";
import { toIstIso } from "@/lib/insights/format";
import { getPublishedSummaries } from "@/lib/insights/service";
import { SERVICES } from "@/lib/services";

// Registry of published, canonical, indexable routes. Utility pages, redirects,
// noindex booking pages, and routes requiring user/account context are excluded.
const STATIC_ROUTES: string[] = [
  "/",
  "/consulting/levels",
  "/auditing/audit-types",
  "/partners",
  "/work",
  "/insights",
  "/resources/faq",
  "/technology-integrations",
  "/engineering-standards",
  "/contact",
  "/legal",
  "/legal/privacy",
  "/legal/terms-of-use",
  "/legal/cookies",
  "/legal/ai-disclaimer",
  "/legal/data-rights",
  "/legal/contact",
  "/legal/data-processing",
  "/legal/accessibility",
];

const EXCLUDED_PATHS = new Set([
  "/accessibility",
  "/legal/terms",
  "/partners/apply",
  "/products/botforge",
  "/sitemap",
  "/start-project",
  "/support",
]);

const priorityFor = (path: string): number => {
  if (path === "/") return 1;
  if (path.startsWith("/services/") || path === "/products/vicero") return 0.9;
  if (path.startsWith("/industries/")) return 0.8;
  if (path.startsWith("/legal")) return 0.3;
  return 0.6;
};

const changeFrequencyFor = (path: string): "weekly" | "monthly" | "yearly" => {
  if (path === "/" || path === "/insights") return "weekly";
  if (path.startsWith("/legal")) return "yearly";
  return "monthly";
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = new Map<string, string | undefined>();
  const add = (candidate: string, lastModified?: string) => {
    const path = candidate.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
    if (!path.startsWith("/") || path.startsWith("//")) return;
    if (path.startsWith("/api/") || path.startsWith("/book/") || EXCLUDED_PATHS.has(path)) return;
    const currentLastModified = routes.get(path);
    if (!routes.has(path) || (!currentLastModified && lastModified)) {
      routes.set(path, lastModified);
    }
  };

  STATIC_ROUTES.forEach((path) => add(path));
  NAV.forEach((group) => group.items?.forEach((item) => add(item.href)));
  SERVICES.forEach((service) => add(`/services/${service.slug}`));
  INDUSTRIES.forEach((industry) => add(`/industries/${industry.slug}`));
  ROLES.forEach((role) => add(`/partners/${role.slug}`));
  // Published articles from the database; lastModified is the update date, else the publication date.
  (await getPublishedSummaries()).forEach((a) => {
    const changed = a.updatedAt ?? a.publishedAt;
    add(`/insights/${a.slug}`, changed ? toIstIso(changed) : undefined);
  });
  PROJECTS.forEach((project) => add(`/work/${project.slug}`));

  return [...routes].map(([path, lastModified]) => ({
    url: `${SITE.url}${path === "/" ? "" : path}`,
    ...(lastModified ? { lastModified } : {}),
    changeFrequency: changeFrequencyFor(path),
    priority: priorityFor(path),
  }));
}
