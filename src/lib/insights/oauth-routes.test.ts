import { createHash, randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: <T,>(fn: T) => fn, revalidateTag: () => undefined, revalidatePath: () => undefined }));

import { GET as authServerMeta } from "@/app/.well-known/oauth-authorization-server/[[...path]]/route";
import { GET as resourceMeta } from "@/app/.well-known/oauth-protected-resource/[[...path]]/route";
import { POST as approve } from "@/app/api/oauth/approve/route";
import { GET as listConnections } from "@/app/api/oauth/connections/route";
import { POST as register } from "@/app/api/oauth/register/route";
import { POST as token } from "@/app/api/oauth/token/route";
import { POST as mcp } from "@/app/api/mcp/route";
import { setDbForTests, type Db } from "./db";
import * as schema from "./schema";

const ADMIN = "t".repeat(40);
const ORIGIN = "https://preview.test";
const REDIRECT = "https://claude.ai/api/mcp/auth_callback";
let client: PGlite;

beforeAll(async () => {
  vi.stubEnv("INSIGHTS_ADMIN_TOKEN", ADMIN);
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  client = new PGlite();
  const d = drizzle(client, { schema });
  await migrate(d, { migrationsFolder: "drizzle" });
  setDbForTests(d as unknown as Db);
});
afterAll(async () => {
  setDbForTests(undefined);
  vi.unstubAllEnvs();
  await client.close();
});
beforeEach(async () => {
  const db = drizzle(client, { schema });
  await db.delete(schema.oauthTokens);
  await db.delete(schema.oauthCodes);
  await db.delete(schema.oauthClients);
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}, form = false) =>
  new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: { "content-type": form ? "application/x-www-form-urlencoded" : "application/json", origin: ORIGIN, ...headers },
    body: form ? new URLSearchParams(body as Record<string, string>).toString() : JSON.stringify(body),
  });

const mcpCall = (auth?: string) =>
  mcp(new Request(`${ORIGIN}/api/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(auth ? { authorization: auth } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  }));

describe("discovery", () => {
  it("publishes protected-resource and authorization-server metadata", async () => {
    const pr = await (await resourceMeta(new Request(`${ORIGIN}/.well-known/oauth-protected-resource`))).json();
    expect(pr).toMatchObject({ resource: `${ORIGIN}/api/mcp`, authorization_servers: [ORIGIN] });
    const as = await (await authServerMeta(new Request(`${ORIGIN}/.well-known/oauth-authorization-server`))).json();
    expect(as).toMatchObject({
      issuer: ORIGIN,
      authorization_endpoint: `${ORIGIN}/oauth/authorize`,
      token_endpoint: `${ORIGIN}/api/oauth/token`,
      registration_endpoint: `${ORIGIN}/api/oauth/register`,
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
    });
  });
});

describe("/api/mcp credentials", () => {
  it("returns 401 with the OAuth discovery hint when there is no credential or a bad one", async () => {
    for (const auth of [undefined, "Bearer wrong", `Bearer aza_${"A".repeat(43)}`]) {
      const res = await mcpCall(auth);
      expect(res.status).toBe(401);
      expect(res.headers.get("www-authenticate")).toContain(`resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource"`);
    }
  });

  it("still accepts the admin token", async () => {
    expect((await mcpCall(`Bearer ${ADMIN}`)).status).toBe(200);
  });
});

describe("full connector flow", () => {
  it("register -> approve -> token -> use /api/mcp -> revoke", async () => {
    const reg = await register(post("/api/oauth/register", { client_name: "Claude", redirect_uris: [REDIRECT] }));
    expect(reg.status).toBe(201);
    const { client_id } = await reg.json();

    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const params = { client_id, redirect_uri: REDIRECT, response_type: "code", code_challenge: challenge, code_challenge_method: "S256", state: "s1" };

    // Wrong admin token: refused, nothing issued.
    expect((await approve(post("/api/oauth/approve", { ...params, passcode: "nope" }))).status).toBe(401);
    // Request from another website: refused.
    expect((await approve(post("/api/oauth/approve", { ...params, passcode: ADMIN }, { origin: "https://evil.example" }))).status).toBe(401);
    // Redirect URI the client never registered: refused, even with the right token.
    expect((await approve(post("/api/oauth/approve", { ...params, redirect_uri: "https://evil.example/cb", passcode: ADMIN }))).status).toBe(400);

    const ok = await approve(post("/api/oauth/approve", { ...params, passcode: ADMIN }));
    expect(ok.status).toBe(200);
    const code = new URL((await ok.json()).redirect).searchParams.get("code")!;

    const tokenRes = await token(post("/api/oauth/token", { grant_type: "authorization_code", code, client_id, redirect_uri: REDIRECT, code_verifier: verifier }, {}, true));
    expect(tokenRes.status).toBe(200);
    const tokens = await tokenRes.json();

    expect((await mcpCall(`Bearer ${tokens.access_token}`)).status).toBe(200);

    // OAuth tokens cannot use the admin REST API.
    const rest = await listConnections(new Request(`${ORIGIN}/api/oauth/connections`, { headers: { authorization: `Bearer ${tokens.access_token}` } }));
    expect(rest.status).toBe(401);
    const admin = await listConnections(new Request(`${ORIGIN}/api/oauth/connections`, { headers: { authorization: `Bearer ${ADMIN}` } }));
    const { connections } = await admin.json();
    expect(connections).toHaveLength(1);

    const { DELETE } = await import("@/app/api/oauth/connections/[id]/route");
    const del = await DELETE(new Request(`${ORIGIN}/api/oauth/connections/${connections[0].id}`, { method: "DELETE", headers: { authorization: `Bearer ${ADMIN}` } }), { params: Promise.resolve({ id: connections[0].id }) });
    expect(del.status).toBe(200);
    expect((await mcpCall(`Bearer ${tokens.access_token}`)).status).toBe(401);
  });

  it("the token endpoint answers with standard OAuth errors", async () => {
    const res = await token(post("/api/oauth/token", { grant_type: "password" }, {}, true));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: "unsupported_grant_type" });
    const bad = await token(post("/api/oauth/token", { grant_type: "authorization_code", code: "azk_x", client_id: "azc_x", code_verifier: "a".repeat(43) }, {}, true));
    expect(await bad.json()).toMatchObject({ error: "invalid_grant" });
  });
});
