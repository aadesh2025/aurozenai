import { authorizationServerMetadata, corsPreflight, oauthJson } from "@/lib/insights/oauth-http";

export const dynamic = "force-dynamic";

/** /.well-known/oauth-authorization-server (RFC 8414). */
export const GET = (request: Request) => oauthJson(authorizationServerMetadata(request));
export const OPTIONS = corsPreflight;
