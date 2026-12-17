import { InsightsError } from "@/lib/insights/errors";
import { handle, hasAuthHeader, json, readJson, requireAdmin } from "@/lib/insights/http";
import { deleteArticle, getArticle, getPublishedArticle, updateArticle } from "@/lib/insights/service";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };

/** GET /api/articles/:slug. No token: published only (404 otherwise). With a valid token: any status. */
export const GET = handle(async (request: Request, { params }: Ctx) => {
  const { slug } = await params;
  if (hasAuthHeader(request)) {
    await requireAdmin(request, "api");
    return json({ article: await getArticle(slug) });
  }
  const article = await getPublishedArticle(slug);
  if (!article) throw new InsightsError("not_found", "Article not found");
  return json({ article });
});

/** PATCH /api/articles/:slug: partial update. */
export const PATCH = handle(async (request: Request, { params }: Ctx) => {
  const ctx = await requireAdmin(request, "api");
  const { slug } = await params;
  return json({ article: await updateArticle(slug, await readJson(request), ctx) });
});

/** DELETE /api/articles/:slug: soft delete. */
export const DELETE = handle(async (request: Request, { params }: Ctx) => {
  const ctx = await requireAdmin(request, "api");
  const { slug } = await params;
  return json(await deleteArticle(slug, ctx));
});
