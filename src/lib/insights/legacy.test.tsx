import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArticleMarkdown } from "@/components/ArticleMarkdown";
import { ARTICLES } from "@/lib/articles";
import { toIstIso } from "./format";
import { escapeMarkdownText, legacyToRow } from "./legacy";
import { extractHeadings } from "./markdown";

const decode = (s: string) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const textOf = (html: string) => decode(html.replace(/<[^>]+>/g, "\n")).split("\n").map((s) => s.trim()).filter(Boolean);

describe("migration of the original articles", () => {
  // The brief said 7; src/lib/articles.ts has 6 (same as on GitHub main).
  it("has all 6 original articles", () => expect(ARTICLES).toHaveLength(6));

  it.each(ARTICLES.map((a) => [a.slug, a] as const))("%s: every heading and paragraph renders exactly as before", (_slug, a) => {
    const row = legacyToRow(a);
    const html = renderToStaticMarkup(<ArticleMarkdown markdown={row.bodyMarkdown!} />);
    const expected = a.body.flatMap((s) => [s.h, ...s.p]);
    expect(textOf(html)).toEqual(expected);
    // Same headings, same anchor ids as the old slugify(), so old #links and the TOC still work.
    const oldSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    expect(extractHeadings(row.bodyMarkdown!).map((h) => h.label)).toEqual(a.body.map((s) => s.h));
    expect(extractHeadings(row.bodyMarkdown!).map((h) => h.id)).toEqual(a.body.map((s) => oldSlug(s.h)));
  });

  it.each(ARTICLES.map((a) => [a.slug, a] as const))("%s: metadata, dates and links are kept", (_slug, a) => {
    const row = legacyToRow(a);
    expect(row).toMatchObject({
      slug: a.slug,
      title: a.title,
      metaTitle: a.metaTitle ?? null,
      description: a.intro,
      category: a.category,
      takeaways: a.takeaways,
      sources: a.sources ?? [],
      relatedServices: a.related,
      status: "published",
    });
    expect(toIstIso(row.publishedAt!)).toBe(`${a.date}T00:00:00+05:30`);
    expect(row.description.length).toBeLessThanOrEqual(160);
  });

  it("escapes Markdown characters in plain text", () => {
    expect(escapeMarkdownText("a *b* _c_ [d](e) <f> see:note")).toBe("a \\*b\\* \\_c\\_ \\[d\\](e) \\<f\\> see\\:note");
  });
});
