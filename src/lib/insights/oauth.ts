import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gt, isNull, lt, notExists, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "./db";
import { InsightsError } from "./errors";
import { oauthClients, oauthCodes, oauthTokens } from "./schema";

/**
 * OAuth 2.1 for the MCP endpoint, so claude.ai custom connectors can connect without a pasted token.
 * Single owner: the only person who can approve a connection is whoever knows INSIGHTS_ADMIN_TOKEN.
 * Public clients with PKCE (S256) only. Codes and tokens are random, stored as SHA-256 hashes, and never logged.
 */

export const OAUTH_SCOPE = "insights";
export const ACCESS_TOKEN_SECONDS = 60 * 60;
export const REFRESH_TOKEN_SECONDS = 30 * 24 * 60 * 60;
export const CODE_SECONDS = 5 * 60;
const MAX_CLIENTS = 200;

/** An OAuth protocol error, rendered as { error, error_description } by the OAuth routes. */
export class OAuthError extends Error {
  constructor(public error: string, public description: string, public status = 400) {
    super(description);
    this.name = "OAuthError";
  }
}

const sha256 = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
const secret = (prefix: string) => `${prefix}${randomBytes(32).toString("base64url")}`;
const inSeconds = (s: number) => new Date(Date.now() + s * 1000);
const PKCE_CHARS = /^[A-Za-z0-9._~-]{43,128}$/;

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** https only; plain http is accepted only for a loopback address (local tools). No credentials or fragments. */
export function isAllowedRedirectUri(value: string): boolean {
  if (value.length > 2000) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.username || url.password || url.hash) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}

const registrationSchema = z
  .object({
    client_name: z.string().trim().min(1).max(100).optional(),
    redirect_uris: z.array(z.string()).min(1).max(5),
    token_endpoint_auth_method: z.string().optional(),
  })
  .loose();

/** RFC 7591 dynamic client registration. */
export async function registerClient(input: unknown) {
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) throw new OAuthError("invalid_client_metadata", "redirect_uris must be 1 to 5 URLs");
  const { client_name, redirect_uris, token_endpoint_auth_method } = parsed.data;
  if (!redirect_uris.every(isAllowedRedirectUri)) throw new OAuthError("invalid_redirect_uri", "redirect_uris must be https URLs (http is allowed only for localhost) with no fragment");
  if (token_endpoint_auth_method && token_endpoint_auth_method !== "none") throw new OAuthError("invalid_client_metadata", "Only public clients (token_endpoint_auth_method none) are supported");

  const db = await getDb();
  // Housekeeping: drop expired codes and registrations that never led to a connection.
  await db.delete(oauthCodes).where(lt(oauthCodes.expiresAt, new Date()));
  await db
    .delete(oauthClients)
    .where(and(lt(oauthClients.createdAt, inSeconds(-24 * 60 * 60)), notExists(db.select({ one: sql`1` }).from(oauthTokens).where(eq(oauthTokens.clientId, oauthClients.clientId)))));
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(oauthClients);
  if (n >= MAX_CLIENTS) throw new OAuthError("temporarily_unavailable", "Client registration is closed for now", 503);

  const clientId = secret("azc_");
  const name = client_name ?? "MCP client";
  await db.insert(oauthClients).values({ clientId, clientName: name, redirectUris: redirect_uris });
  return {
    client_id: clientId,
    client_name: name,
    redirect_uris,
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    scope: OAUTH_SCOPE,
  };
}

export type AuthorizeRequest = {
  clientId: string;
  clientName: string;
  redirectUri: string;
  codeChallenge: string;
  state: string | null;
};

/** Checks the query parameters of an authorization request against the registered client. Throws before anything is shown or redirected. */
export async function validateAuthorizeRequest(params: Record<string, string | undefined>): Promise<AuthorizeRequest> {
  const clientId = params.client_id;
  if (!clientId) throw new OAuthError("invalid_request", "client_id is required");
  const db = await getDb();
  const [client] = await db.select().from(oauthClients).where(eq(oauthClients.clientId, clientId)).limit(1);
  if (!client) throw new OAuthError("invalid_request", "Unknown client. Register the client first.");
  const redirectUri = params.redirect_uri ?? (client.redirectUris.length === 1 ? client.redirectUris[0] : undefined);
  if (!redirectUri || !client.redirectUris.includes(redirectUri)) throw new OAuthError("invalid_request", "redirect_uri does not match the registered client");
  if (params.response_type !== "code") throw new OAuthError("unsupported_response_type", "response_type must be code");
  if (params.code_challenge_method !== "S256") throw new OAuthError("invalid_request", "code_challenge_method must be S256");
  if (!params.code_challenge || !PKCE_CHARS.test(params.code_challenge)) throw new OAuthError("invalid_request", "code_challenge is missing or malformed");
  const state = params.state ?? null;
  if (state !== null && state.length > 1000) throw new OAuthError("invalid_request", "state is too long");
  return { clientId, clientName: client.clientName, redirectUri, codeChallenge: params.code_challenge, state };
}

/** Called only after the owner has proven they know the admin token. Returns the URL to send the browser to. */
export async function issueAuthorizationRedirect(request: AuthorizeRequest): Promise<string> {
  const code = secret("azk_");
  const db = await getDb();
  await db.insert(oauthCodes).values({
    codeHash: sha256(code),
    clientId: request.clientId,
    redirectUri: request.redirectUri,
    codeChallenge: request.codeChallenge,
    expiresAt: inSeconds(CODE_SECONDS),
  });
  const url = new URL(request.redirectUri);
  url.searchParams.set("code", code);
  if (request.state !== null) url.searchParams.set("state", request.state);
  return url.toString();
}

async function mintTokens(clientId: string, previousRefreshHash: string | null = null, rowId?: string) {
  const accessToken = secret("aza_");
  const refreshToken = secret("azr_");
  const db = await getDb();
  const values = {
    accessHash: sha256(accessToken),
    refreshHash: sha256(refreshToken),
    previousRefreshHash,
    accessExpiresAt: inSeconds(ACCESS_TOKEN_SECONDS),
    refreshExpiresAt: inSeconds(REFRESH_TOKEN_SECONDS),
  };
  if (rowId) {
    const rotated = await db
      .update(oauthTokens)
      .set(values)
      .where(and(eq(oauthTokens.id, rowId), eq(oauthTokens.refreshHash, previousRefreshHash ?? ""), isNull(oauthTokens.revokedAt)))
      .returning({ id: oauthTokens.id });
    if (rotated.length === 0) throw new OAuthError("invalid_grant", "The refresh token is no longer valid");
  } else {
    await db.insert(oauthTokens).values({ clientId, ...values });
  }
  return { access_token: accessToken, token_type: "Bearer", expires_in: ACCESS_TOKEN_SECONDS, refresh_token: refreshToken, scope: OAUTH_SCOPE };
}

export async function exchangeAuthorizationCode(input: { code?: string; clientId?: string; redirectUri?: string; codeVerifier?: string }) {
  const { code, clientId, redirectUri, codeVerifier } = input;
  if (!code || !clientId || !codeVerifier) throw new OAuthError("invalid_request", "code, client_id and code_verifier are required");
  if (!PKCE_CHARS.test(codeVerifier)) throw new OAuthError("invalid_grant", "code_verifier is malformed");
  const db = await getDb();
  // One atomic step: only a code that is unused and unexpired can be spent, and only once.
  const [row] = await db
    .update(oauthCodes)
    .set({ usedAt: new Date() })
    .where(and(eq(oauthCodes.codeHash, sha256(code)), isNull(oauthCodes.usedAt), gt(oauthCodes.expiresAt, new Date())))
    .returning();
  if (!row) throw new OAuthError("invalid_grant", "The authorization code is invalid, expired or already used");
  if (row.clientId !== clientId) throw new OAuthError("invalid_grant", "The code was issued to a different client");
  if (redirectUri && redirectUri !== row.redirectUri) throw new OAuthError("invalid_grant", "redirect_uri does not match the authorization request");
  const challenge = createHash("sha256").update(codeVerifier, "utf8").digest("base64url");
  if (!safeEqual(challenge, row.codeChallenge)) throw new OAuthError("invalid_grant", "PKCE verification failed");
  return mintTokens(clientId);
}

export async function refreshAccessToken(input: { refreshToken?: string; clientId?: string }) {
  const { refreshToken, clientId } = input;
  if (!refreshToken || !clientId) throw new OAuthError("invalid_request", "refresh_token and client_id are required");
  const hash = sha256(refreshToken);
  const db = await getDb();
  const [row] = await db.select().from(oauthTokens).where(eq(oauthTokens.refreshHash, hash)).limit(1);
  if (!row) {
    // An already-replaced refresh token being used again means it leaked: revoke that whole connection.
    await db.update(oauthTokens).set({ revokedAt: new Date() }).where(and(eq(oauthTokens.previousRefreshHash, hash), isNull(oauthTokens.revokedAt)));
    throw new OAuthError("invalid_grant", "The refresh token is not valid");
  }
  if (row.clientId !== clientId || row.revokedAt || row.refreshExpiresAt <= new Date()) throw new OAuthError("invalid_grant", "The refresh token is not valid");
  return mintTokens(row.clientId, hash, row.id);
}

/** True only for an unexpired, unrevoked access token that this server issued. Never throws: any database problem means "not valid". */
export async function verifyAccessToken(token: string): Promise<{ connectionId: string; clientId: string } | null> {
  if (!/^aza_[A-Za-z0-9_-]{43}$/.test(token)) return null;
  try {
    const db = await getDb();
    const [row] = await db
      .select({ id: oauthTokens.id, clientId: oauthTokens.clientId, lastUsedAt: oauthTokens.lastUsedAt })
      .from(oauthTokens)
      .where(and(eq(oauthTokens.accessHash, sha256(token)), isNull(oauthTokens.revokedAt), gt(oauthTokens.accessExpiresAt, new Date())))
      .limit(1);
    if (!row) return null;
    if (!row.lastUsedAt || row.lastUsedAt.getTime() < Date.now() - 60_000) {
      await db.update(oauthTokens).set({ lastUsedAt: new Date() }).where(eq(oauthTokens.id, row.id)).catch(() => undefined);
    }
    return { connectionId: row.id, clientId: row.clientId };
  } catch (error) {
    console.error("[insights] oauth token check failed:", error instanceof Error ? error.name : typeof error);
    return null;
  }
}

export type ConnectionDto = { id: string; clientName: string; createdAt: string; lastUsedAt: string | null; active: boolean };

export async function listConnections(): Promise<ConnectionDto[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: oauthTokens.id,
      clientName: oauthClients.clientName,
      createdAt: oauthTokens.createdAt,
      lastUsedAt: oauthTokens.lastUsedAt,
      revokedAt: oauthTokens.revokedAt,
      refreshExpiresAt: oauthTokens.refreshExpiresAt,
    })
    .from(oauthTokens)
    .innerJoin(oauthClients, eq(oauthClients.clientId, oauthTokens.clientId))
    .orderBy(desc(oauthTokens.createdAt))
    .limit(100);
  return rows.map((r) => ({
    id: r.id,
    clientName: r.clientName,
    createdAt: r.createdAt.toISOString(),
    lastUsedAt: r.lastUsedAt?.toISOString() ?? null,
    active: !r.revokedAt && r.refreshExpiresAt > new Date(),
  }));
}

export async function revokeConnection(id: string): Promise<void> {
  if (!z.uuid().safeParse(id).success) throw new InsightsError("not_found", "Connection not found");
  const db = await getDb();
  const rows = await db.update(oauthTokens).set({ revokedAt: new Date() }).where(eq(oauthTokens.id, id)).returning({ id: oauthTokens.id });
  if (rows.length === 0) throw new InsightsError("not_found", "Connection not found");
}

export async function revokeAllConnections(): Promise<number> {
  const db = await getDb();
  const rows = await db.update(oauthTokens).set({ revokedAt: new Date() }).where(isNull(oauthTokens.revokedAt)).returning({ id: oauthTokens.id });
  return rows.length;
}
