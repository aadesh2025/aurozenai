import { neon } from "@neondatabase/serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let db: Db | undefined;
let override: Db | undefined;

export function getDb(): Db {
  if (override) return override;
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    db = drizzle(neon(url), { schema }) as unknown as Db;
  }
  return db;
}

/** Tests only: point the service at an in-memory database. */
export function setDbForTests(testDb: Db | undefined) {
  override = testDb;
}

export function hasDatabase(): boolean {
  return Boolean(override || process.env.DATABASE_URL);
}
