/**
 * One-time move of the hardcoded articles (src/lib/articles.ts) into the database.
 *
 *   npx tsx --env-file=<env file> scripts/seed-insights.ts            preview only, writes nothing
 *   npx tsx --env-file=<env file> scripts/seed-insights.ts --apply    insert the articles
 *   ... --compare=<slug>                                                print a before/after of one article
 *
 * Keeps slugs, titles, dates and links. Skips slugs that already exist, so it is safe to run twice.
 * Never prints the database address.
 */
import { eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { ARTICLES } from "../src/lib/articles";
import { toIstIso } from "../src/lib/insights/format";
import { legacyToRow } from "../src/lib/insights/legacy";
import * as schema from "../src/lib/insights/schema";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const apply = process.argv.includes("--apply");
const compareSlug = process.argv.find((a) => a.startsWith("--compare="))?.split("=")[1];

async function connect(): Promise<{ db: Db; close: () => Promise<void>; kind: string }> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (pass --env-file)");
  if (url.startsWith("pglite:")) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const client = new PGlite(url.slice("pglite:".length));
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: "drizzle" });
    return { db: db as unknown as Db, close: () => client.close(), kind: "local practice database" };
  }
  const { neon } = await import("@neondatabase/serverless");
  const { drizzle } = await import("drizzle-orm/neon-http");
  return { db: drizzle(neon(url), { schema }) as unknown as Db, close: async () => {}, kind: `Neon (${new URL(url).hostname.split(".")[0]}...)` };
}

function printComparison(slug: string) {
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) throw new Error(`No article "${slug}"`);
  const r = legacyToRow(a);
  const show = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));
  console.log(`\n=== BEFORE / AFTER: ${slug} ===\n`);
  const rows: [string, unknown, unknown][] = [
    ["slug", a.slug, r.slug],
    ["title", a.title, r.title],
    ["metaTitle", a.metaTitle ?? "(none)", r.metaTitle ?? "(none)"],
    ["intro -> description", a.intro, r.description],
    ["category", a.category, r.category],
    ["date -> publishedAt", a.date, toIstIso(r.publishedAt!)],
    ["dateModified -> updatedAt", a.dateModified ?? "(none)", r.updatedAt ? toIstIso(r.updatedAt) : "(none)"],
    ["takeaways", a.takeaways, r.takeaways],
    ["related -> relatedServices", a.related, r.relatedServices],
    ["sources", a.sources ?? [], r.sources],
  ];
  for (const [k, before, after] of rows) {
    console.log(`${k}\n  before: ${show(before)}\n  after:  ${show(after)}  ${show(before) === show(after) || k.includes("->") ? "" : "  <-- CHANGED"}`);
  }
  console.log(`\nbody: ${a.body.length} sections, ${a.body.reduce((n, s) => n + s.p.length, 0)} paragraphs -> Markdown below\n--- body_markdown ---\n${r.bodyMarkdown}\n---------------------`);
}

async function main() {
  if (compareSlug) printComparison(compareSlug);
  const { db, close, kind } = await connect();
  try {
    console.log(`\nTarget: ${kind}. Mode: ${apply ? "APPLY (writes)" : "preview (no writes)"}`);
    let inserted = 0;
    for (const a of ARTICLES) {
      const [exists] = await db.select({ id: schema.articles.id }).from(schema.articles).where(eq(schema.articles.slug, a.slug)).limit(1);
      if (exists) {
        console.log(`  skip    ${a.slug} (already in database)`);
        continue;
      }
      if (!apply) {
        console.log(`  would insert ${a.slug}`);
        continue;
      }
      const [row] = await db.insert(schema.articles).values(legacyToRow(a)).returning({ id: schema.articles.id });
      await db.insert(schema.auditLog).values({ action: "seed_article", articleId: row.id, actor: "seed", ip: null });
      inserted += 1;
      console.log(`  insert  ${a.slug}`);
    }
    console.log(apply ? `\nDone: ${inserted} inserted.` : "\nPreview only. Re-run with --apply to write.");
  } finally {
    await close();
  }
}

main().catch((e) => {
  console.error("Seed failed:", e instanceof Error ? e.message.replace(/postgres(ql)?:\/\/\S+/g, "<db-url>") : e);
  process.exit(1);
});
