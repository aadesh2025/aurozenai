import { corsPreflight, oauthJson, protectedResourceMetadata } from "@/lib/insights/oauth-http";

export const dynamic = "force-dynamic";

/** /.well-known/oauth-protected-resource (also with the resource path appended, as some MCP clients ask). */
export const GET = (request: Request) => oauthJson(protectedResourceMetadata(request));
export const OPTIONS = corsPreflight;
