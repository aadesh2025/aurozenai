import { toIstDate } from "@/lib/insights/format";
import { articleUrl, getPublishedArticle } from "@/lib/insights/service";

// Cached like the article page; expired by revalidatePath on publish/update/unpublish/delete.
export const dynamic = "force-static";
export const revalidate = 3600;

/** Plain Markdown version of a published article, for AI tools and readers (also served at /insights/<slug>.md). */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await getPublishedArticle(slug);
  if (!a || !a.publishedAt) {
    return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const url = articleUrl(a.slug);
  const lines = [
    `# ${a.title}`,
    "",
    `> ${a.description}`,
    "",
    `- URL: ${url}`,
    `- Category: ${a.category}`,
    ...(a.tags.length ? [`- Tags: ${a.tags.join(", ")}`] : []),
    `- Author: ${a.author}`,
    `- Published: ${toIstDate(a.publishedAt)}`,
    ...(a.updatedAt ? [`- Updated: ${toIstDate(a.updatedAt)}`] : []),
    "",
    ...(a.takeaways.length ? ["## Key takeaways", "", ...a.takeaways.map((t) => `- ${t}`), ""] : []),
    a.bodyMarkdown.trim(),
    "",
    ...(a.sources.length ? ["## References", "", ...a.sources.map((s) => `- [${s.label}](${s.url})`), ""] : []),
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${url}>; rel="canonical"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
