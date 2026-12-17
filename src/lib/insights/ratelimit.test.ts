import { afterEach, describe, expect, it, vi } from "vitest";

const req = () => new Request("https://x.test/api/articles", { method: "POST" });
// Modules are re-imported per test, so check the error code rather than the class identity.
const code = (p: Promise<unknown>) => p.then(() => "ok", (e: { code?: string }) => e.code ?? String(e));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("write rate limit", () => {
  it("refuses writes on Vercel when Upstash is not configured (fails closed)", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    const { enforceWriteRateLimit } = await import("./ratelimit");
    expect(await code(enforceWriteRateLimit(req()))).toBe("service_unavailable");
  });

  it("allows 60 writes a minute per IP, then blocks (local fallback)", async () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    const { enforceWriteRateLimit, WRITE_LIMIT_PER_MINUTE } = await import("./ratelimit");
    expect(WRITE_LIMIT_PER_MINUTE).toBe(60);
    for (let i = 0; i < 60; i++) expect(await code(enforceWriteRateLimit(req()))).toBe("ok");
    expect(await code(enforceWriteRateLimit(req()))).toBe("rate_limited");
  });
});
