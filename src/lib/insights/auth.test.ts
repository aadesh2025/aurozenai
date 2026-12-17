import { describe, expect, it } from "vitest";
import { bearerToken, isAuthorizedRequest, isValidAdminToken } from "./auth";

const SECRET = "s3cr3t-token-for-tests-0123456789abcdef";

describe("admin token check", () => {
  it("accepts the exact token", () => expect(isValidAdminToken(SECRET, SECRET)).toBe(true));
  it.each([
    ["wrong token", "nope"],
    ["prefix of the token", SECRET.slice(0, -1)],
    ["token plus extra", `${SECRET}x`],
    ["different case", SECRET.toUpperCase()],
    ["empty", ""],
    ["null", null],
    ["undefined", undefined],
  ])("rejects %s", (_label, presented) => expect(isValidAdminToken(presented as string | null | undefined, SECRET)).toBe(false));

  it("rejects everything when no token is configured", () => {
    expect(isValidAdminToken("", undefined)).toBe(false);
    expect(isValidAdminToken("anything", "")).toBe(false);
  });
  it("rejects everything when the configured token is too short", () => {
    expect(isValidAdminToken("short", "short")).toBe(false);
  });
});

describe("Authorization header", () => {
  it("parses a Bearer header", () => expect(bearerToken(`Bearer ${SECRET}`)).toBe(SECRET));
  it.each([null, "", "Basic abc", "Bearer", "Bearer a b", SECRET])("ignores %j", (h) => expect(bearerToken(h)).toBeNull());

  it("authorizes a request only with the right token", () => {
    const prev = process.env.INSIGHTS_ADMIN_TOKEN;
    process.env.INSIGHTS_ADMIN_TOKEN = SECRET;
    try {
      const req = (h?: string) => new Request("https://x.test/api/articles", { method: "POST", headers: h ? { authorization: h } : {} });
      expect(isAuthorizedRequest(req(`Bearer ${SECRET}`))).toBe(true);
      expect(isAuthorizedRequest(req("Bearer wrong"))).toBe(false);
      expect(isAuthorizedRequest(req())).toBe(false);
    } finally {
      process.env.INSIGHTS_ADMIN_TOKEN = prev;
    }
  });
});
