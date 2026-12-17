import { handle, hasAuthHeader, json, readJson, requireAdmin } from "@/lib/insights/http";
import { createDraft, getPublishedSummaries, listArticles } from "@/lib/insights/service";

export const dynamic = "force-dynamic";

/**
 * GET /api/articles
 * No token: published articles only. With a valid token: every status, filterable by ?status=&category=&tag=.
 */
export const GET = handle(async (request: Request) => {
  if (!hasAuthHeader(request)) return json({ articles: await getPublishedSummaries() });
  await requireAdmin(request, "api");
  const q = new URL(request.url).searchParams;
  const filter = Object.fromEntries(["status", "category", "tag"].flatMap((k) => (q.get(k) ? [[k, q.get(k)]] : [])));
  return json({ articles: await listArticles(filter) });
});

/** POST /api/articles: create a draft (never publishes). */
export const POST = handle(async (request: Request) => {
  const ctx = await requireAdmin(request, "api");
  return json({ article: await createDraft(await readJson(request), ctx) }, 201);
});
