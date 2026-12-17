import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Outside a Next.js server there is no cache: run cached functions directly and record revalidations.
const revalidated = vi.hoisted(() => ({ tags: [] as string[], paths: [] as string[] }));
vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...a: never[]) => unknown>(fn: T) => fn,
  revalidateTag: (t: string) => revalidated.tags.push(t),
  revalidatePath: (p: string) => revalidated.paths.push(p),
}));

import { setDbForTests, type Db } from "./db";
import { InsightsError } from "./errors";
import * as schema from "./schema";
import * as svc from "./service";

const ctx = { actor: "api" as const, ip: "203.0.113.7" };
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
  await db.delete(schema.auditLog);
  await db.delete(schema.articles);
  revalidated.tags.length = 0;
  revalidated.paths.length = 0;
});

const draft = (over: Record<string, unknown> = {}) =>
  svc.createDraft({ title: "Hello World", description: "A test article", category: "Testing", bodyMarkdown: "## One\n\nBody text.", ...over }, ctx);

const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return "ok";
  } catch (e) {
    return e instanceof InsightsError ? e.code : `unexpected ${String(e)}`;
  }
};

describe("article lifecycle", () => {
  it("create_draft always creates a draft that the public cannot see", async () => {
    const a = await draft();
    expect(a).toMatchObject({ slug: "hello-world", status: "draft", publishedAt: null, url: null });
    expect(await svc.getPublishedArticle("hello-world")).toBeNull();
    expect(await svc.getPublishedSummaries()).toEqual([]);
  });

  it("publish makes it public with a live URL and expires the cache", async () => {
    await draft();
    const p = await svc.publishArticle("hello-world", ctx);
    expect(p.status).toBe("published");
    expect(p.url).toBe("https://aurozenai.com/insights/hello-world");
    expect(p.publishedAt).not.toBeNull();
    expect(p.updatedAt).toBeNull();
    expect(revalidated.tags).toContain("insights");
    expect(revalidated.paths).toEqual(expect.arrayContaining(["/insights/hello-world", "/insights", "/sitemap.xml", "/insights/feed.xml", "/llms.txt"]));
    expect((await svc.getPublishedArticle("hello-world"))?.title).toBe("Hello World");
  });

  it("update bumps updated_at; unpublish hides it; republish keeps the original date", async () => {
    await draft();
    const first = await svc.publishArticle("hello-world", ctx);
    const u = await svc.updateArticle("hello-world", { title: "Hello Again" }, ctx);
    expect(u.updatedAt).not.toBeNull();
    expect((await svc.getPublishedArticle("hello-world"))?.title).toBe("Hello Again");

    await svc.unpublishArticle("hello-world", ctx);
    expect(await svc.getPublishedArticle("hello-world")).toBeNull();

    const again = await svc.publishArticle("hello-world", ctx);
    expect(again.publishedAt).toBe(first.publishedAt);
  });

  it("delete is a soft delete: hidden everywhere, row kept, slug reserved", async () => {
    await draft();
    await svc.publishArticle("hello-world", ctx);
    await svc.deleteArticle("hello-world", ctx);
    expect(await svc.getPublishedArticle("hello-world")).toBeNull();
    expect(await code(svc.getArticle("hello-world"))).toBe("not_found");
    expect(await db.select().from(schema.articles)).toHaveLength(1);
    expect(await code(draft())).toBe("conflict");
  });

  it("writes an audit row per change, storing a hashed IP only", async () => {
    await draft();
    await svc.publishArticle("hello-world", ctx);
    const rows = await db.select().from(schema.auditLog);
    expect(rows.map((r) => r.action).sort()).toEqual(["create_draft", "publish_article"]);
    expect(rows.every((r) => r.actor === "api" && r.ip && r.ip !== ctx.ip)).toBe(true);
  });
});

describe("rules", () => {
  it("rejects duplicate slugs", async () => {
    await draft();
    expect(await code(draft())).toBe("conflict");
  });
  it("allows a slug change only before first publication", async () => {
    await draft();
    expect((await svc.updateArticle("hello-world", { slug: "renamed" }, ctx)).slug).toBe("renamed");
    await svc.publishArticle("renamed", ctx);
    expect(await code(svc.updateArticle("renamed", { slug: "again" }, ctx))).toBe("conflict");
  });
  it("refuses to publish an empty article", async () => {
    await draft({ bodyMarkdown: "" });
    expect(await code(svc.publishArticle("hello-world", ctx))).toBe("validation_error");
  });
  it("refuses a cover image without alt text, including via a partial update", async () => {
    await draft();
    expect(await code(svc.updateArticle("hello-world", { coverImageUrl: "https://img.test/a.png" }, ctx))).toBe("validation_error");
  });
  it("refuses invalid YouTube shortcodes", async () => {
    expect(await code(draft({ bodyMarkdown: "::youtube{id=nope}" }))).toBe("validation_error");
  });
  it("treats malformed slugs as not found", async () => {
    expect(await code(svc.getArticle("../etc/passwd"))).toBe("not_found");
    expect(await svc.getPublishedArticle("Bad Slug")).toBeNull();
  });
  it("filters the admin list by status, category and tag", async () => {
    await draft({ tags: ["n8n"] });
    await draft({ title: "Other", category: "Voice" });
    await svc.publishArticle("other", ctx);
    expect((await svc.listArticles({ status: "draft" })).map((a) => a.slug)).toEqual(["hello-world"]);
    expect((await svc.listArticles({ category: "voice" })).map((a) => a.slug)).toEqual(["other"]);
    expect((await svc.listArticles({ tag: "n8n" })).map((a) => a.slug)).toEqual(["hello-world"]);
  });
});
