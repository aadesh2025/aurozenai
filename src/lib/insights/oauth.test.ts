import { createHash, randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setDbForTests, type Db } from "./db";
import * as schema from "./schema";
import * as oauth from "./oauth";

let client: PGlite;
let db: Db;

beforeAll(async () => {
  client = new PGlite();
  const d = drizzle(client, { schema });
  await migrate(d, { migrationsFolder: "drizzle" });
  db = d as unknown as Db;
  setDbForTests(db);
});
afterAll(async () => {
  setDbForTests(undefined);
  await client.close();
});
beforeEach(async () => {
  await db.delete(schema.oauthTokens);
  await db.delete(schema.oauthCodes);
  await db.delete(schema.oauthClients);
});

const REDIRECT = "https://claude.ai/api/mcp/auth_callback";
const errorOf = async (p: Promise<unknown>) => {
  try {
    await p;
    return "ok";
  } catch (e) {
    return e instanceof oauth.OAuthError ? e.error : `unexpected ${String(e)}`;
  }
};

const pkce = () => {
  const verifier = randomBytes(32).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
};

async function registered(uris = [REDIRECT]) {
  return oauth.registerClient({ client_name: "Claude", redirect_uris: uris });
}

/** Runs the whole sign-in: register, authorize, redeem the code. */
async function connect() {
  const c = await registered();
  const { verifier, challenge } = pkce();
  const req = await oauth.validateAuthorizeRequest({ client_id: c.client_id, redirect_uri: REDIRECT, response_type: "code", code_challenge: challenge, code_challenge_method: "S256", state: "xyz" });
  const redirect = new URL(await oauth.issueAuthorizationRedirect(req));
  const code = redirect.searchParams.get("code")!;
  const tokens = await oauth.exchangeAuthorizationCode({ code, clientId: c.client_id, redirectUri: REDIRECT, codeVerifier: verifier });
  return { c, verifier, challenge, code, redirect, tokens };
}

describe("client registration", () => {
  it("registers a public client", async () => {
    const c = await registered();
    expect(c).toMatchObject({ client_name: "Claude", redirect_uris: [REDIRECT], token_endpoint_auth_method: "none" });
    expect(c.client_id).toMatch(/^azc_/);
  });

  it("only accepts https redirect URIs, or http on localhost", async () => {
    for (const bad of ["http://evil.example/cb", "javascript:alert(1)", "https://user:pw@claude.ai/cb", "https://claude.ai/cb#frag", "not a url"]) {
      expect(await errorOf(registered([bad]))).toBe("invalid_redirect_uri");
    }
    expect(await errorOf(registered(["http://localhost:3333/callback"]))).toBe("ok");
    expect(await errorOf(registered(["http://127.0.0.1:3333/callback"]))).toBe("ok");
  });

  it("rejects missing or too many redirect URIs and confidential clients", async () => {
    expect(await errorOf(oauth.registerClient({ redirect_uris: [] }))).toBe("invalid_client_metadata");
    expect(await errorOf(oauth.registerClient({}))).toBe("invalid_client_metadata");
    expect(await errorOf(oauth.registerClient({ redirect_uris: Array(6).fill(REDIRECT) }))).toBe("invalid_client_metadata");
    expect(await errorOf(oauth.registerClient({ redirect_uris: [REDIRECT], token_endpoint_auth_method: "client_secret_basic" }))).toBe("invalid_client_metadata");
  });
});

describe("authorization request", () => {
  const base = (c: { client_id: string }, over: Record<string, string | undefined> = {}) => ({
    client_id: c.client_id, redirect_uri: REDIRECT, response_type: "code", code_challenge: pkce().challenge, code_challenge_method: "S256", ...over,
  });

  it("accepts a valid request", async () => {
    const c = await registered();
    expect(await oauth.validateAuthorizeRequest(base(c))).toMatchObject({ clientName: "Claude", redirectUri: REDIRECT });
  });

  it("rejects an unknown client, a different redirect URI, and a missing or plain PKCE challenge", async () => {
    const c = await registered();
    expect(await errorOf(oauth.validateAuthorizeRequest(base({ client_id: "azc_nope" })))).toBe("invalid_request");
    expect(await errorOf(oauth.validateAuthorizeRequest(base(c, { redirect_uri: "https://evil.example/cb" })))).toBe("invalid_request");
    expect(await errorOf(oauth.validateAuthorizeRequest(base(c, { code_challenge: undefined })))).toBe("invalid_request");
    expect(await errorOf(oauth.validateAuthorizeRequest(base(c, { code_challenge_method: "plain" })))).toBe("invalid_request");
    expect(await errorOf(oauth.validateAuthorizeRequest(base(c, { response_type: "token" })))).toBe("unsupported_response_type");
  });

  it("builds the redirect with the code and the state", async () => {
    const { redirect } = await connect();
    expect(redirect.origin + redirect.pathname).toBe(REDIRECT);
    expect(redirect.searchParams.get("state")).toBe("xyz");
    expect(redirect.searchParams.get("code")).toMatch(/^azk_/);
  });
});

describe("code exchange", () => {
  it("returns working tokens, and stores only hashes", async () => {
    const { tokens } = await connect();
    expect(tokens).toMatchObject({ token_type: "Bearer", expires_in: 3600 });
    expect(await oauth.verifyAccessToken(tokens.access_token)).not.toBeNull();
    const rows = await db.select().from(schema.oauthTokens);
    expect(JSON.stringify(rows)).not.toContain(tokens.access_token);
    expect(JSON.stringify(rows)).not.toContain(tokens.refresh_token);
  });

  it("a code works once", async () => {
    const { c, code, verifier } = await connect();
    expect(await errorOf(oauth.exchangeAuthorizationCode({ code, clientId: c.client_id, redirectUri: REDIRECT, codeVerifier: verifier }))).toBe("invalid_grant");
  });

  it("fails with the wrong PKCE verifier, the wrong client, or the wrong redirect URI", async () => {
    const c = await registered();
    const other = await registered();
    const { verifier, challenge } = pkce();
    const issue = async () =>
      new URL(await oauth.issueAuthorizationRedirect(await oauth.validateAuthorizeRequest({ client_id: c.client_id, redirect_uri: REDIRECT, response_type: "code", code_challenge: challenge, code_challenge_method: "S256" }))).searchParams.get("code")!;
    expect(await errorOf(oauth.exchangeAuthorizationCode({ code: await issue(), clientId: c.client_id, redirectUri: REDIRECT, codeVerifier: pkce().verifier }))).toBe("invalid_grant");
    expect(await errorOf(oauth.exchangeAuthorizationCode({ code: await issue(), clientId: other.client_id, redirectUri: REDIRECT, codeVerifier: verifier }))).toBe("invalid_grant");
    expect(await errorOf(oauth.exchangeAuthorizationCode({ code: await issue(), clientId: c.client_id, redirectUri: "https://evil.example/cb", codeVerifier: verifier }))).toBe("invalid_grant");
    expect(await errorOf(oauth.exchangeAuthorizationCode({ code: await issue(), clientId: c.client_id, redirectUri: REDIRECT, codeVerifier: verifier }))).toBe("ok");
  });

  it("rejects an expired code", async () => {
    const c = await registered();
    const { verifier, challenge } = pkce();
    const code = new URL(await oauth.issueAuthorizationRedirect(await oauth.validateAuthorizeRequest({ client_id: c.client_id, redirect_uri: REDIRECT, response_type: "code", code_challenge: challenge, code_challenge_method: "S256" }))).searchParams.get("code")!;
    await db.update(schema.oauthCodes).set({ expiresAt: new Date(Date.now() - 1000) });
    expect(await errorOf(oauth.exchangeAuthorizationCode({ code, clientId: c.client_id, redirectUri: REDIRECT, codeVerifier: verifier }))).toBe("invalid_grant");
  });

  it("rejects missing fields and made-up codes", async () => {
    expect(await errorOf(oauth.exchangeAuthorizationCode({}))).toBe("invalid_request");
    expect(await errorOf(oauth.exchangeAuthorizationCode({ code: "azk_fake", clientId: "azc_x", codeVerifier: "a".repeat(43) }))).toBe("invalid_grant");
  });
});

describe("access tokens", () => {
  it("rejects malformed, unknown, expired and revoked tokens", async () => {
    const { tokens } = await connect();
    expect(await oauth.verifyAccessToken("")).toBeNull();
    expect(await oauth.verifyAccessToken("aza_short")).toBeNull();
    expect(await oauth.verifyAccessToken(`aza_${"A".repeat(43)}`)).toBeNull();
    expect(await oauth.verifyAccessToken(tokens.refresh_token)).toBeNull();

    await db.update(schema.oauthTokens).set({ accessExpiresAt: new Date(Date.now() - 1000) });
    expect(await oauth.verifyAccessToken(tokens.access_token)).toBeNull();
  });

  it("stops working as soon as the connection is revoked", async () => {
    const { tokens } = await connect();
    const [conn] = await oauth.listConnections();
    expect(conn).toMatchObject({ clientName: "Claude", active: true });
    await oauth.revokeConnection(conn.id);
    expect(await oauth.verifyAccessToken(tokens.access_token)).toBeNull();
    expect(await errorOf(oauth.refreshAccessToken({ refreshToken: tokens.refresh_token, clientId: (await db.select().from(schema.oauthClients))[0].clientId }))).toBe("invalid_grant");
    expect((await oauth.listConnections())[0].active).toBe(false);
  });

  it("revoke-all disconnects everything", async () => {
    const a = await connect();
    const b = await connect();
    expect(await oauth.revokeAllConnections()).toBe(2);
    expect(await oauth.verifyAccessToken(a.tokens.access_token)).toBeNull();
    expect(await oauth.verifyAccessToken(b.tokens.access_token)).toBeNull();
  });

  it("revoking an unknown or malformed id is a not_found", async () => {
    await expect(oauth.revokeConnection("not-a-uuid")).rejects.toMatchObject({ code: "not_found" });
    await expect(oauth.revokeConnection("11111111-1111-4111-8111-111111111111")).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("refresh tokens", () => {
  it("rotates: the new pair works, the old access token stops", async () => {
    const { c, tokens } = await connect();
    const next = await oauth.refreshAccessToken({ refreshToken: tokens.refresh_token, clientId: c.client_id });
    expect(next.access_token).not.toBe(tokens.access_token);
    expect(await oauth.verifyAccessToken(next.access_token)).not.toBeNull();
    expect(await oauth.verifyAccessToken(tokens.access_token)).toBeNull();
  });

  it("reusing an old refresh token revokes the whole connection", async () => {
    const { c, tokens } = await connect();
    const next = await oauth.refreshAccessToken({ refreshToken: tokens.refresh_token, clientId: c.client_id });
    expect(await errorOf(oauth.refreshAccessToken({ refreshToken: tokens.refresh_token, clientId: c.client_id }))).toBe("invalid_grant");
    expect(await oauth.verifyAccessToken(next.access_token)).toBeNull();
    const [row] = await db.select().from(schema.oauthTokens).where(eq(schema.oauthTokens.clientId, c.client_id));
    expect(row.revokedAt).not.toBeNull();
  });

  it("rejects the wrong client and expired refresh tokens", async () => {
    const { c, tokens } = await connect();
    const other = await registered();
    expect(await errorOf(oauth.refreshAccessToken({ refreshToken: tokens.refresh_token, clientId: other.client_id }))).toBe("invalid_grant");
    await db.update(schema.oauthTokens).set({ refreshExpiresAt: new Date(Date.now() - 1000) });
    expect(await errorOf(oauth.refreshAccessToken({ refreshToken: tokens.refresh_token, clientId: c.client_id }))).toBe("invalid_grant");
  });
});
