import "server-only";
import { SITE } from "@/lib/site";
import { OAuthError, OAUTH_SCOPE } from "./oauth";

const BASE = { "Cache-Control": "no-store", Pragma: "no-cache" };
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

/** Production always uses the canonical domain; previews and local runs use the address they were reached at. */
export function issuerOrigin(request: Request): string {
  return process.env.VERCEL_ENV === "production" ? SITE.url : new URL(request.url).origin;
}

export const mcpUrl = (request: Request) => `${issuerOrigin(request)}/api/mcp`;
export const resourceMetadataUrl = (request: Request) => `${issuerOrigin(request)}/.well-known/oauth-protected-resource`;

export const oauthJson = (data: unknown, status = 200, cors = true) =>
  Response.json(data, { status, headers: cors ? { ...BASE, ...CORS } : BASE });

export const corsPreflight = () => new Response(null, { status: 204, headers: CORS });

export function oauthErrorResponse(error: unknown, cors = true): Response {
  if (error instanceof OAuthError) return oauthJson({ error: error.error, error_description: error.description }, error.status, cors);
  console.error("[insights] oauth error:", error instanceof Error ? error.name : typeof error);
  return oauthJson({ error: "server_error", error_description: "Something went wrong" }, 500, cors);
}

/** RFC 9728: tells MCP clients which authorization server protects /api/mcp. */
export function protectedResourceMetadata(request: Request) {
  return { resource: mcpUrl(request), authorization_servers: [issuerOrigin(request)], bearer_methods_supported: ["header"], scopes_supported: [OAUTH_SCOPE] };
}

/** RFC 8414: where to register, authorize and get tokens. */
export function authorizationServerMetadata(request: Request) {
  const origin = issuerOrigin(request);
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    registration_endpoint: `${origin}/api/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: [OAUTH_SCOPE],
  };
}

/** Reads a small JSON or form body for the OAuth endpoints. */
export async function readOAuthBody(request: Request): Promise<Record<string, unknown>> {
  const type = (request.headers.get("content-type") ?? "").toLowerCase();
  const text = await request.text();
  if (Buffer.byteLength(text) > 16 * 1024) throw new OAuthError("invalid_request", "Request body is too large", 413);
  try {
    if (type.includes("application/json")) {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
      throw new Error("not an object");
    }
    if (type.includes("application/x-www-form-urlencoded")) return Object.fromEntries(new URLSearchParams(text));
  } catch {
    throw new OAuthError("invalid_request", "The request body is not valid");
  }
  throw new OAuthError("invalid_request", "Send JSON or application/x-www-form-urlencoded");
}

export const str = (v: unknown): string | undefined => (typeof v === "string" && v.length <= 4096 ? v : undefined);
