import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { MARKDOWN_GUIDE } from "@/lib/insights/guide";
import { bearerToken, isAuthorizedRequest } from "@/lib/insights/auth";
import { errorResponse } from "@/lib/insights/http";
import { verifyAccessToken } from "@/lib/insights/oauth";
import { resourceMetadataUrl } from "@/lib/insights/oauth-http";
import { enforceWriteRateLimit, getClientIp } from "@/lib/insights/ratelimit";
import { toPublicError } from "@/lib/insights/errors";
import * as svc from "@/lib/insights/service";
import type { ActorContext } from "@/lib/insights/service";
import { createDraftSchema, listFilterSchema, slugSchema, updateArticleSchema, uploadImageSchema } from "@/lib/insights/validation";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };
const ok = (data: unknown): ToolResult => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
const fail = (error: unknown): ToolResult => {
  const e = toPublicError(error);
  return { content: [{ type: "text", text: JSON.stringify({ error: { code: e.code, message: e.message } }) }], isError: true };
};
const run = async (fn: () => Promise<unknown>): Promise<ToolResult> => {
  try {
    return ok(await fn());
  } catch (error) {
    return fail(error);
  }
};

const slugInput = z.object({ slug: slugSchema.describe("The article slug, e.g. \"when-should-a-business-use-rag\".") }).strict();
const FIELDS_HELP = `Fields: title, description (max 160 chars, used as the intro and search snippet), category (e.g. "AI Automation"), tags (lowercase strings), metaTitle (optional SEO title, max 70), coverImageUrl + coverImageAlt (alt required when a cover is set; get the URL from upload_image), bodyMarkdown, takeaways (3-5 short bullet strings), sources ([{label, url}]), relatedSlugs (other article slugs), relatedServices (service page slugs such as "ai-automation"), author.`;

function buildHandler(ctx: ActorContext) {
  return createMcpHandler(
    (server) => {
      server.registerTool(
        "list_articles",
        {
          title: "List articles",
          description: "List AUROZEN AI blog articles (without bodies). Filter by status (draft | published | archived | all; default all), category, or tag. Each item has its live url when published.",
          inputSchema: listFilterSchema,
        },
        async (args) => run(async () => ({ articles: await svc.listArticles(args) })),
      );

      server.registerTool(
        "get_article",
        {
          title: "Get article",
          description: "Get one article by slug, any status, including the full bodyMarkdown. Use this before update_article to see the current text.",
          inputSchema: slugInput,
        },
        async ({ slug }) => run(async () => ({ article: await svc.getArticle(slug) })),
      );

      server.registerTool(
        "create_draft",
        {
          title: "Create draft",
          description: `Create a new article as a DRAFT. It is never published by this tool and is not visible to the public until publish_article is called. If slug is omitted it is made from the title (lowercase-kebab, max 80 chars). The slug becomes the URL https://aurozenai.com/blog/<slug> and cannot change after the first publish.\n${FIELDS_HELP}\n\n${MARKDOWN_GUIDE}`,
          inputSchema: createDraftSchema,
        },
        async (args) => run(async () => ({ article: await svc.createDraft(args, ctx), next: "Review it with get_article, then call publish_article to make it live." })),
      );

      server.registerTool(
        "update_article",
        {
          title: "Update article",
          description: `Partially update an article: send only the fields to change, plus its slug. Arrays (tags, takeaways, sources, ...) are replaced as a whole. Updating a published article changes the live page within seconds and sets its "updated" date. "newSlug" renames a draft that has never been published.\n${FIELDS_HELP}\n\n${MARKDOWN_GUIDE}`,
          inputSchema: z.object({ slug: slugInput.shape.slug, newSlug: slugSchema.optional(), changes: updateArticleSchema.optional().describe("The fields to change.") }).strict(),
        },
        async ({ slug, newSlug, changes }) => run(async () => ({ article: await svc.updateArticle(slug, { ...changes, ...(newSlug ? { slug: newSlug } : {}) }, ctx) })),
      );

      server.registerTool(
        "upload_image",
        {
          title: "Upload image",
          description: "Upload a PNG, JPEG, WebP or AVIF image (max 5 MB; in practice about 3 MB when sent as base64) for an article. Send exactly one of base64 or imageUrl (a public URL to copy), plus alt text. Location/camera metadata is removed. Returns the stored image url (use it as coverImageUrl) and a ready-to-paste Markdown snippet for the body.",
          inputSchema: uploadImageSchema,
        },
        async (args) => run(async () => ({ image: await svc.uploadImage(args, ctx) })),
      );

      server.registerTool(
        "publish_article",
        {
          title: "Publish article",
          description: "Publish an article so it is public at https://aurozenai.com/blog/<slug>, in the listing, sitemap, RSS and llms.txt within seconds. Returns the live url. Publishing again after unpublish keeps the original publication date.",
          inputSchema: slugInput,
        },
        async ({ slug }) => run(async () => ({ article: await svc.publishArticle(slug, ctx) })),
      );

      server.registerTool(
        "unpublish_article",
        {
          title: "Unpublish article",
          description: "Take a published article offline (status becomes archived; its URL returns 404). It can be edited and published again.",
          inputSchema: slugInput,
        },
        async ({ slug }) => run(async () => ({ article: await svc.unpublishArticle(slug, ctx) })),
      );

      server.registerTool(
        "delete_article",
        {
          title: "Delete article",
          description: "Delete an article (soft delete: it disappears everywhere and its slug cannot be reused, but the record is kept). Prefer unpublish_article if it may come back.",
          inputSchema: slugInput,
          annotations: { destructiveHint: true },
        },
        async ({ slug }) => run(async () => await svc.deleteArticle(slug, ctx)),
      );
    },
    { serverInfo: { name: "aurozen-insights", version: "1.0.0" } },
  );
}

const unauthorizedMcp = (request: Request) =>
  Response.json(
    { error: { code: "unauthorized", message: "Unauthorized" } },
    {
      status: 401,
      headers: {
        "Cache-Control": "no-store",
        // Tells MCP clients (claude.ai connectors) where to start the OAuth sign-in.
        "WWW-Authenticate": `Bearer realm="insights", resource_metadata="${resourceMetadataUrl(request)}"`,
      },
    },
  );

/**
 * Every MCP request: rate limit (60/min/IP) -> credentials -> MCP.
 * Two ways in: the admin bearer token (Claude Code, Cursor, scripts) or an OAuth access token issued
 * to a connector the owner approved (claude.ai). Without either, a 401 points the client at the OAuth metadata.
 */
async function handler(request: Request): Promise<Response> {
  try {
    await enforceWriteRateLimit(request);
  } catch (error) {
    return errorResponse(error);
  }
  const ip = getClientIp(request);
  if (isAuthorizedRequest(request)) return buildHandler({ actor: "mcp", ip })(request);
  const token = bearerToken(request.headers.get("authorization"));
  if (token && (await verifyAccessToken(token))) return buildHandler({ actor: "mcp", ip })(request);
  return unauthorizedMcp(request);
}

export { handler as GET, handler as POST, handler as DELETE };
