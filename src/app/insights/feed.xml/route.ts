import { escapeXml } from "@/lib/insights/format";
import { articleUrl, getPublishedSummaries } from "@/lib/insights/service";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = 3600;

/** RSS 2.0 feed of the 50 newest published articles. */
export async function GET() {
  const items = (await getPublishedSummaries()).slice(0, 50);
  const newest = items.find((a) => a.publishedAt);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escapeXml(`${SITE.name} Insights`)}</title>
<link>${SITE.url}/insights</link>
<description>Practical articles on AI consulting, automation, agents, knowledge systems, voice, and integration.</description>
<language>en</language>
<atom:link href="${SITE.url}/insights/feed.xml" rel="self" type="application/rss+xml"/>
${newest?.publishedAt ? `<lastBuildDate>${new Date(newest.updatedAt ?? newest.publishedAt).toUTCString()}</lastBuildDate>\n` : ""}${items
    .map((a) => {
      const url = articleUrl(a.slug);
      return `<item>
<title>${escapeXml(a.title)}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
<description>${escapeXml(a.description)}</description>
<category>${escapeXml(a.category)}</category>
${a.tags.map((t) => `<category>${escapeXml(t)}</category>\n`).join("")}${a.publishedAt ? `<pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>\n` : ""}</item>`;
    })
    .join("\n")}
</channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
