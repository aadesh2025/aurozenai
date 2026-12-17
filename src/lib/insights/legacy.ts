import type { Article } from "@/lib/articles";
import { istMidnight } from "./format";
import type { NewArticleRow } from "./schema";

/**
 * Escapes characters that Markdown (or the directive syntax) would otherwise interpret,
 * so the original plain text renders exactly as written.
 */
export function escapeMarkdownText(text: string): string {
  return text
    .replace(/[\\`*_[\]<>|~]/g, (c) => `\\${c}`)
    .replace(/:(?=[A-Za-z])/g, "\\:")
    .replace(/^(\s*)([#>+-]|\d+[.)])(\s)/, (_m, s, mark, sp) => `${s}\\${mark}${sp}`);
}

/** Converts the original { h, p[] } article body into Markdown: one "## heading" per section. */
export function legacyBodyToMarkdown(body: Article["body"]): string {
  return body
    .map((section) => [`## ${escapeMarkdownText(section.h)}`, ...section.p.map(escapeMarkdownText)].join("\n\n"))
    .join("\n\n");
}

/** Maps a hardcoded article to a database row, keeping its slug and dates. */
export function legacyToRow(a: Article): NewArticleRow {
  return {
    slug: a.slug,
    title: a.title,
    metaTitle: a.metaTitle ?? null,
    description: a.intro,
    category: a.category,
    tags: [],
    coverImageUrl: null,
    coverImageAlt: null,
    bodyMarkdown: legacyBodyToMarkdown(a.body),
    takeaways: a.takeaways,
    sources: a.sources ?? [],
    relatedSlugs: [],
    // The original "related" list points at service pages.
    relatedServices: a.related,
    author: "AUROZEN AI",
    status: "published",
    publishedAt: istMidnight(a.date),
    updatedAt: a.dateModified ? istMidnight(a.dateModified) : null,
  };
}
