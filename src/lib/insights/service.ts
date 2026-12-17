import "server-only";
import { and, arrayContains, desc, eq, isNull, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { SITE } from "@/lib/site";
import { getDb } from "./db";
import { InsightsError } from "./errors";
import { decodeBase64Image, fetchRemoteImage, storeImage, type UploadedImage } from "./images";
import { readingTimeMinutes } from "./markdown";
import { hashIp } from "./ratelimit";
import { INSIGHTS_TAG, revalidateInsights } from "./revalidate";
import { articles, auditLog, type ArticleRow, type ArticleStatus, type AuditActor, type Source } from "./schema";
import {
  createDraftSchema,
  findMarkdownProblems,
  isValidSlug,
  listFilterSchema,
  slugify,
  slugSchema,
  updateArticleSchema,
  uploadImageSchema,
} from "./validation";

/** Who is making a change. `ip` is the raw client IP; only its hash is stored. */
export type ActorContext = { actor: AuditActor; ip: string | null };

/** An article as returned by every API and used by the pages. Dates are ISO strings so it can be cached. */
export type ArticleDto = {
  id: string;
  slug: string;
  title: string;
  metaTitle: string | null;
  description: string;
  category: string;
  tags: string[];
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  bodyMarkdown: string;
  takeaways: string[];
  sources: Source[];
  relatedSlugs: string[];
  relatedServices: string[];
  author: string;
  status: ArticleStatus;
  publishedAt: string | null;
  updatedAt: string | null;
  createdAt: string;
  readingTimeMinutes: number;
  /** Live public URL. Null unless the article is published. */
  url: string | null;
};
export type ArticleSummary = Omit<ArticleDto, "bodyMarkdown">;

export const articleUrl = (slug: string) => `${SITE.url}/insights/${slug}`;
const iso = (d: Date | string | null) => (d ? new Date(d).toISOString() : null);

function toDto(row: ArticleRow): ArticleDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    metaTitle: row.metaTitle,
    description: row.description,
    category: row.category,
    tags: row.tags,
    coverImageUrl: row.coverImageUrl,
    coverImageAlt: row.coverImageAlt,
    bodyMarkdown: row.bodyMarkdown,
    takeaways: row.takeaways,
    sources: row.sources,
    relatedSlugs: row.relatedSlugs,
    relatedServices: row.relatedServices,
    author: row.author,
    status: row.status,
    publishedAt: iso(row.publishedAt),
    updatedAt: iso(row.updatedAt),
    createdAt: iso(row.createdAt)!,
    readingTimeMinutes: readingTimeMinutes(row.bodyMarkdown),
    url: row.status === "published" ? articleUrl(row.slug) : null,
  };
}

const toSummary = (row: ArticleRow): ArticleSummary => {
  const dto: Partial<ArticleDto> = toDto(row);
  delete dto.bodyMarkdown;
  return dto as ArticleSummary;
};

async function audit(action: string, articleId: string | null, ctx: ActorContext) {
  const db = await getDb();
  await db.insert(auditLog).values({ action, articleId, actor: ctx.actor, ip: hashIp(ctx.ip) });
}

function parseSlug(slug: unknown): string {
  const r = slugSchema.safeParse(slug);
  if (!r.success) throw new InsightsError("not_found", "Article not found");
  return r.data;
}

/** Non-deleted article by slug, any status. */
async function findLive(slug: string): Promise<ArticleRow> {
  const db = await getDb();
  const [row] = await db.select().from(articles).where(and(eq(articles.slug, parseSlug(slug)), isNull(articles.deletedAt))).limit(1);
  if (!row) throw new InsightsError("not_found", `No article with slug "${slug}"`);
  return row;
}

async function slugTaken(slug: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.select({ id: articles.id }).from(articles).where(eq(articles.slug, slug)).limit(1);
  return Boolean(row);
}

function assertMarkdown(markdown: string | undefined) {
  if (!markdown) return;
  const problems = findMarkdownProblems(markdown);
  if (problems.length) throw new InsightsError("validation_error", problems.join(" "));
}

function assertCoverAlt(url: string | null | undefined, alt: string | null | undefined) {
  if (url && !alt?.trim()) throw new InsightsError("validation_error", "coverImageAlt: required when coverImageUrl is set");
}

// ---------------------------------------------------------------- admin (token required at the route)

export async function listArticles(filter: unknown = {}): Promise<ArticleSummary[]> {
  const f = listFilterSchema.parse(filter ?? {});
  const db = await getDb();
  const where = [isNull(articles.deletedAt)];
  if (f.status && f.status !== "all") where.push(eq(articles.status, f.status));
  if (f.category) where.push(sql`lower(${articles.category}) = lower(${f.category})`);
  if (f.tag) where.push(arrayContains(articles.tags, [f.tag]));
  const rows = await db
    .select()
    .from(articles)
    .where(and(...where))
    .orderBy(sql`${articles.publishedAt} DESC NULLS FIRST`, desc(articles.createdAt));
  return rows.map(toSummary);
}

export async function getArticle(slug: string): Promise<ArticleDto> {
  return toDto(await findLive(slug));
}

export async function createDraft(input: unknown, ctx: ActorContext): Promise<ArticleDto> {
  const v = createDraftSchema.parse(input);
  const slug = v.slug ?? slugify(v.title);
  if (!isValidSlug(slug)) throw new InsightsError("validation_error", "slug: could not derive a valid slug from the title; pass one explicitly");
  assertMarkdown(v.bodyMarkdown);
  if (await slugTaken(slug)) throw new InsightsError("conflict", `Slug "${slug}" is already used (deleted articles keep their slug). Choose another.`);

  const db = await getDb();
  const [row] = await db
    .insert(articles)
    .values({ ...v, slug, status: "draft", publishedAt: null, updatedAt: null })
    .returning();
  await audit("create_draft", row.id, ctx);
  return toDto(row);
}

export async function updateArticle(slug: string, patch: unknown, ctx: ActorContext): Promise<ArticleDto> {
  const current = await findLive(slug);
  const v = updateArticleSchema.parse(patch);

  if (v.slug && v.slug !== current.slug) {
    if (current.publishedAt) throw new InsightsError("conflict", "The slug of an article that has been published cannot change, because its URL would break.");
    if (await slugTaken(v.slug)) throw new InsightsError("conflict", `Slug "${v.slug}" is already used.`);
  }
  assertCoverAlt(
    v.coverImageUrl !== undefined ? v.coverImageUrl : current.coverImageUrl,
    v.coverImageAlt !== undefined ? v.coverImageAlt : current.coverImageAlt,
  );
  assertMarkdown(v.bodyMarkdown);

  const db = await getDb();
  const [row] = await db
    .update(articles)
    .set({ ...v, updatedAt: new Date() })
    .where(eq(articles.id, current.id))
    .returning();
  await audit("update_article", row.id, ctx);
  if (current.status === "published") revalidateInsights([current.slug, row.slug]);
  return toDto(row);
}

export async function publishArticle(slug: string, ctx: ActorContext): Promise<ArticleDto> {
  const current = await findLive(slug);
  if (!current.bodyMarkdown.trim()) throw new InsightsError("validation_error", "bodyMarkdown: cannot publish an empty article");
  assertCoverAlt(current.coverImageUrl, current.coverImageAlt);
  assertMarkdown(current.bodyMarkdown);
  if (current.status === "published") return toDto(current);

  const firstPublish = !current.publishedAt;
  const db = await getDb();
  const [row] = await db
    .update(articles)
    .set({
      status: "published",
      publishedAt: current.publishedAt ?? new Date(),
      // Edits made while it was a never-published draft are not "updates" to readers.
      ...(firstPublish ? { updatedAt: null } : {}),
    })
    .where(eq(articles.id, current.id))
    .returning();
  await audit("publish_article", row.id, ctx);
  revalidateInsights([row.slug]);
  return toDto(row);
}

export async function unpublishArticle(slug: string, ctx: ActorContext): Promise<ArticleDto> {
  const current = await findLive(slug);
  if (current.status !== "published") return toDto(current);
  const db = await getDb();
  const [row] = await db.update(articles).set({ status: "archived" }).where(eq(articles.id, current.id)).returning();
  await audit("unpublish_article", row.id, ctx);
  revalidateInsights([row.slug]);
  return toDto(row);
}

/** Soft delete: the row stays in the database (and keeps its slug) but disappears everywhere. */
export async function deleteArticle(slug: string, ctx: ActorContext): Promise<{ slug: string; deleted: true }> {
  const current = await findLive(slug);
  const db = await getDb();
  await db.update(articles).set({ deletedAt: new Date(), status: "archived" }).where(eq(articles.id, current.id));
  await audit("delete_article", current.id, ctx);
  if (current.status === "published") revalidateInsights([current.slug]);
  return { slug: current.slug, deleted: true };
}

/** Uploads from base64 or a public URL (MCP and JSON REST). */
export async function uploadImage(input: unknown, ctx: ActorContext): Promise<UploadedImage> {
  const v = uploadImageSchema.parse(input);
  const buffer = v.base64 ? decodeBase64Image(v.base64) : await fetchRemoteImage(v.imageUrl!);
  return uploadImageBuffer(buffer, v.alt, ctx);
}

/** Uploads raw bytes (REST multipart form). */
export async function uploadImageBuffer(buffer: Buffer, alt: string, ctx: ActorContext): Promise<UploadedImage> {
  if (!alt.trim()) throw new InsightsError("validation_error", "alt: required");
  const result = await storeImage(buffer, alt);
  await audit("upload_image", null, ctx);
  return result;
}

// ---------------------------------------------------------------- public (no token; published only)

const published = and(eq(articles.status, "published"), isNull(articles.deletedAt));

async function queryPublishedSummaries(): Promise<ArticleSummary[]> {
  const db = await getDb();
  const rows = await db.select().from(articles).where(published).orderBy(desc(articles.publishedAt), desc(articles.createdAt));
  return rows.map(toSummary);
}

async function queryPublishedArticle(slug: string): Promise<ArticleDto | null> {
  const db = await getDb();
  const [row] = await db.select().from(articles).where(and(published, eq(articles.slug, slug))).limit(1);
  return row ? toDto(row) : null;
}

// Cached reads, tagged so every publish/update/unpublish/delete expires them at once.
// The list holds no article bodies, which keeps each cache entry small.
const cachedSummaries = unstable_cache(queryPublishedSummaries, ["insights-published-summaries"], { tags: [INSIGHTS_TAG], revalidate: 3600 });
const cachedArticle = unstable_cache(queryPublishedArticle, ["insights-published-article"], { tags: [INSIGHTS_TAG], revalidate: 3600 });

/** All published articles (without bodies), newest first. */
export function getPublishedSummaries(): Promise<ArticleSummary[]> {
  return cachedSummaries();
}

/** One published article, or null for drafts, archived, deleted and unknown slugs. */
export async function getPublishedArticle(slug: string): Promise<ArticleDto | null> {
  if (!isValidSlug(slug)) return null;
  return cachedArticle(slug);
}
