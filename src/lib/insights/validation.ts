import { z } from "zod";
import { ARTICLE_STATUSES } from "./schema";

export const SLUG_MAX = 80;
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

/** True only for absolute http(s) URLs with a host. Rejects javascript:, data:, file:, etc. */
export function isHttpUrl(value: string): boolean {
  if (typeof value !== "string" || value.length > 2048 || /\s/.test(value)) return false;
  try {
    const u = new URL(value);
    return (u.protocol === "https:" || u.protocol === "http:") && Boolean(u.hostname);
  } catch {
    return false;
  }
}

/** Slugs that would clash with fixed routes such as /api/articles/images. */
export const RESERVED_SLUGS = new Set(["images", "feed", "md", "new", "admin"]);

export function isValidSlug(value: string): boolean {
  return typeof value === "string" && value.length > 0 && value.length <= SLUG_MAX && SLUG_PATTERN.test(value) && !RESERVED_SLUGS.has(value);
}

/** Lowercase-kebab version of a title, cut to the slug limit on a word boundary. */
export function slugify(input: string): string {
  const s = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (s.length <= SLUG_MAX) return s;
  const cut = s.slice(0, SLUG_MAX);
  return (cut.includes("-") ? cut.slice(0, cut.lastIndexOf("-")) : cut).replace(/-+$/g, "");
}

const trimmed = (max: number) => z.string().trim().min(1).max(max);
const slugSchema = z.string().trim().refine(isValidSlug, {
  message: `Slug must be lowercase letters, digits and single hyphens (max ${SLUG_MAX} chars), e.g. "my-article-title"`,
});
const httpUrl = z.string().trim().refine(isHttpUrl, { message: "Must be an http(s) URL" });
const sourceSchema = z.object({ label: trimmed(200), url: httpUrl });
const tagSchema = z.string().trim().toLowerCase().min(1).max(40);

const articleFields = {
  title: trimmed(200),
  metaTitle: z.string().trim().max(70).nullable().optional(),
  description: trimmed(160).describe("Summary shown under the title and in search results. Max 160 characters."),
  category: trimmed(60),
  tags: z.array(tagSchema).max(12).optional(),
  coverImageUrl: httpUrl.nullable().optional(),
  coverImageAlt: z.string().trim().max(300).nullable().optional(),
  bodyMarkdown: z.string().max(200_000).optional(),
  takeaways: z.array(trimmed(300)).max(10).optional(),
  sources: z.array(sourceSchema).max(50).optional(),
  relatedSlugs: z.array(slugSchema).max(6).optional(),
  relatedServices: z.array(slugSchema).max(6).optional(),
  author: trimmed(100).optional(),
};

const coverAltRule = <T extends { coverImageUrl?: string | null; coverImageAlt?: string | null }>(v: T) =>
  !v.coverImageUrl || Boolean(v.coverImageAlt && v.coverImageAlt.trim());
const coverAltIssue = { message: "coverImageAlt is required when coverImageUrl is set", path: ["coverImageAlt"] };

export const createDraftSchema = z
  .object({ slug: slugSchema.optional(), ...articleFields })
  .strict()
  .refine(coverAltRule, coverAltIssue);

export const updateArticleSchema = z
  .object({
    slug: slugSchema.optional(),
    title: articleFields.title.optional(),
    description: articleFields.description.optional(),
    category: articleFields.category.optional(),
    metaTitle: articleFields.metaTitle,
    tags: articleFields.tags,
    coverImageUrl: articleFields.coverImageUrl,
    coverImageAlt: articleFields.coverImageAlt,
    bodyMarkdown: articleFields.bodyMarkdown,
    takeaways: articleFields.takeaways,
    sources: articleFields.sources,
    relatedSlugs: articleFields.relatedSlugs,
    relatedServices: articleFields.relatedServices,
    author: articleFields.author,
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Provide at least one field to update" });

export const listFilterSchema = z
  .object({
    status: z.enum([...ARTICLE_STATUSES, "all"]).optional(),
    category: z.string().trim().max(60).optional(),
    tag: tagSchema.optional(),
  })
  .strict();

export { slugSchema };
export type CreateDraftInput = z.infer<typeof createDraftSchema>;
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;
export type ListFilter = z.infer<typeof listFilterSchema>;

/** Checks the YouTube shortcodes in a Markdown body. Returns the problems found. */
export function findMarkdownProblems(markdown: string): string[] {
  const problems: string[] = [];
  for (const m of markdown.matchAll(/::youtube(?:\[[^\]]*\])?\{([^}]*)\}/g)) {
    const id = /(?:^|\s)id=["']?([^"'\s}]+)/.exec(m[1])?.[1];
    if (!id || !YOUTUBE_ID_PATTERN.test(id)) problems.push(`Invalid YouTube shortcode "${m[0]}". Use ::youtube[Video title]{id=VIDEO_ID} with the 11-character video ID.`);
  }
  for (const m of markdown.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)) {
    if (!isHttpUrl(m[1])) problems.push(`Image URL "${m[1]}" must be an absolute http(s) URL.`);
  }
  return problems;
}

export const uploadImageSchema = z
  .object({
    base64: z.string().min(1).optional().describe("The image file as base64 (a data: URL prefix is fine)."),
    imageUrl: z.string().trim().refine(isHttpUrl, { message: "Must be an http(s) URL" }).optional().describe("A public http(s) URL of the image to copy into storage."),
    alt: trimmed(300).describe("Alt text describing the image for screen readers. Required."),
  })
  .strict()
  .refine((v) => Boolean(v.base64) !== Boolean(v.imageUrl), { message: "Provide exactly one of base64 or imageUrl" });
export type UploadImageInput = z.infer<typeof uploadImageSchema>;
