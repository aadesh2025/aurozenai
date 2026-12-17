import { handle, json, requireAdmin } from "@/lib/insights/http";
import { unpublishArticle } from "@/lib/insights/service";

export const dynamic = "force-dynamic";

/** POST /api/articles/:slug/unpublish */
export const POST = handle(async (request: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const ctx = await requireAdmin(request, "api");
  const { slug } = await params;
  return json({ article: await unpublishArticle(slug, ctx) });
});
