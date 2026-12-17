import "server-only";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

// Next.js bundles pages and route handlers separately, so this module can be loaded more than once
// in the same server process. Keep one connection per process on globalThis; an embedded (pglite)
// database must never be opened twice, or the copies go stale and then fail to start.
const shared = globalThis as typeof globalThis & { __insightsDb?: Promise<Db> };
let override: Db | undefined;

/**
 * Production: Neon over HTTP (DATABASE_URL=postgres://...).
 * Local development only: DATABASE_URL=pglite:./.pglite runs an embedded Postgres in a project folder,
 * migrated on first use, so testing never touches the real database.
 */
export function getDb(): Promise<Db> {
  if (override) return Promise.resolve(override);
  shared.__insightsDb ??= connect().catch((error) => {
    shared.__insightsDb = undefined;
    throw error;
  });
  return shared.__insightsDb;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (url.startsWith("pglite:")) {
    if (process.env.NODE_ENV === "production" && process.env.VERCEL === "1") throw new Error("pglite is for local development only");
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const db = drizzle(new PGlite(url.slice("pglite:".length) || undefined), { schema });
    await migrate(db, { migrationsFolder: "drizzle" });
    return db as unknown as Db;
  }
  const { neon } = await import("@neondatabase/serverless");
  const { drizzle } = await import("drizzle-orm/neon-http");
  return drizzle(neon(url), { schema }) as unknown as Db;
}

/** Tests only: point the service at an in-memory database. */
export function setDbForTests(testDb: Db | undefined) {
  override = testDb;
}
