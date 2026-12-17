import { describe, expect, it } from "vitest";
import { createDraftSchema, findMarkdownProblems, isHttpUrl, isValidSlug, slugify, updateArticleSchema } from "./validation";

describe("slug validation", () => {
  it.each(["ai-audit-vs-ai-consulting", "n8n-ai-workflow-automation", "a", "abc123"])("accepts %s", (s) => {
    expect(isValidSlug(s)).toBe(true);
  });
  it.each(["", "Upper-Case", "double--hyphen", "-leading", "trailing-", "has space", "under_score", "a/b", "../etc", "é", "a".repeat(81)])(
    "rejects %j",
    (s) => expect(isValidSlug(s)).toBe(false),
  );
  it("accepts exactly 80 characters", () => expect(isValidSlug("a".repeat(80))).toBe(true));
  it("slugify makes a valid slug from a title", () => {
    expect(slugify("AI Audit vs. AI Consulting: What's the Difference?")).toBe("ai-audit-vs-ai-consulting-what-s-the-difference");
    expect(slugify("Café Déjà Vu")).toBe("cafe-deja-vu");
    const long = slugify("word ".repeat(40));
    expect(long.length).toBeLessThanOrEqual(80);
    expect(isValidSlug(long)).toBe(true);
  });
});

describe("URL validation", () => {
  it.each(["https://aurozenai.com", "http://example.com/a?b=c#d", "https://docs.n8n.io/integrations/"])("accepts %s", (u) => {
    expect(isHttpUrl(u)).toBe(true);
  });
  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    " javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox",
    "file:///etc/passwd",
    "ftp://example.com",
    "//example.com",
    "/relative/path",
    "https://exa mple.com",
    "not a url",
  ])("rejects %j", (u) => expect(isHttpUrl(u)).toBe(false));

  it("rejects a javascript: source URL in the create schema", () => {
    const r = createDraftSchema.safeParse({ title: "T", description: "D", category: "C", sources: [{ label: "x", url: "javascript:alert(1)" }] });
    expect(r.success).toBe(false);
  });
  it("rejects a javascript: cover image URL", () => {
    const r = updateArticleSchema.safeParse({ coverImageUrl: "javascript:alert(1)" });
    expect(r.success).toBe(false);
  });
});

describe("article fields", () => {
  const base = { title: "Title", description: "Desc", category: "Cat" };
  it("limits description to 160 characters", () => {
    expect(createDraftSchema.safeParse({ ...base, description: "x".repeat(160) }).success).toBe(true);
    expect(createDraftSchema.safeParse({ ...base, description: "x".repeat(161) }).success).toBe(false);
  });
  it("requires alt text when a cover image is set", () => {
    expect(createDraftSchema.safeParse({ ...base, coverImageUrl: "https://x.test/a.png" }).success).toBe(false);
    expect(createDraftSchema.safeParse({ ...base, coverImageUrl: "https://x.test/a.png", coverImageAlt: "A chart" }).success).toBe(true);
  });
  it("rejects unknown fields, including status", () => {
    expect(createDraftSchema.safeParse({ ...base, status: "published" }).success).toBe(false);
    expect(updateArticleSchema.safeParse({ status: "published" }).success).toBe(false);
  });
  it("rejects an empty update", () => expect(updateArticleSchema.safeParse({}).success).toBe(false));
});

describe("markdown checks", () => {
  it("accepts a valid YouTube shortcode", () => {
    expect(findMarkdownProblems("::youtube[Demo]{id=dQw4w9WgXcQ}")).toEqual([]);
  });
  it("flags a bad YouTube id and a non-http image", () => {
    expect(findMarkdownProblems("::youtube{id=bad}")).toHaveLength(1);
    expect(findMarkdownProblems("![x](javascript:alert(1))")).toHaveLength(1);
  });
});
