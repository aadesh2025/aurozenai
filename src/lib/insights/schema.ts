import { sql } from "drizzle-orm";
import { check, index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export type Source = { label: string; url: string };
export const ARTICLE_STATUSES = ["draft", "published", "archived"] as const;
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];
export const AUDIT_ACTORS = ["mcp", "api", "seed"] as const;
export type AuditActor = (typeof AUDIT_ACTORS)[number];

export const articles = pgTable(
  "articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    metaTitle: text("meta_title"),
    description: text("description").notNull(),
    category: text("category").notNull(),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    coverImageUrl: text("cover_image_url"),
    coverImageAlt: text("cover_image_alt"),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    takeaways: text("takeaways").array().notNull().default(sql`'{}'::text[]`),
    sources: jsonb("sources").$type<Source[]>().notNull().default(sql`'[]'::jsonb`),
    // Article slugs shown as "Related articles".
    relatedSlugs: text("related_slugs").array().notNull().default(sql`'{}'::text[]`),
    // Service slugs shown as "Related capabilities" (kept from the original articles).
    relatedServices: text("related_services").array().notNull().default(sql`'{}'::text[]`),
    author: text("author").notNull().default("AUROZEN AI"),
    status: text("status", { enum: ARTICLE_STATUSES }).notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    // Set only when an article is materially edited after publication.
    updatedAt: timestamp("updated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check("articles_slug_format", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(${t.slug}) <= 80`),
    check("articles_status_valid", sql`${t.status} IN ('draft', 'published', 'archived')`),
    check("articles_description_length", sql`char_length(${t.description}) <= 160`),
    index("articles_status_published_idx").on(t.status, t.publishedAt),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    action: text("action").notNull(),
    articleId: uuid("article_id").references(() => articles.id),
    actor: text("actor", { enum: AUDIT_ACTORS }).notNull(),
    // SHA-256 of the client IP, not the raw address (privacy).
    ip: text("ip"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_article_idx").on(t.articleId)],
);

export type ArticleRow = typeof articles.$inferSelect;
export type NewArticleRow = typeof articles.$inferInsert;

// --- OAuth for the MCP endpoint (claude.ai custom connectors). Secrets are stored only as SHA-256 hashes. ---

/** An MCP client that registered itself (RFC 7591). Public clients only: PKCE protects the flow. */
export const oauthClients = pgTable("oauth_clients", {
  clientId: text("client_id").primaryKey(),
  clientName: text("client_name").notNull(),
  redirectUris: text("redirect_uris").array().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** A one-time authorization code, valid for a few minutes, issued after the owner approves a connection. */
export const oauthCodes = pgTable("oauth_codes", {
  codeHash: text("code_hash").primaryKey(),
  clientId: text("client_id").notNull().references(() => oauthClients.clientId, { onDelete: "cascade" }),
  redirectUri: text("redirect_uri").notNull(),
  codeChallenge: text("code_challenge").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One approved connection: a short-lived access token plus a rotating refresh token. Revoke by setting revokedAt. */
export const oauthTokens = pgTable(
  "oauth_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: text("client_id").notNull().references(() => oauthClients.clientId, { onDelete: "cascade" }),
    accessHash: text("access_hash").notNull().unique(),
    refreshHash: text("refresh_hash").notNull().unique(),
    // Hash of the refresh token this one replaced; presenting it again means it was stolen, so the connection is revoked.
    previousRefreshHash: text("previous_refresh_hash"),
    accessExpiresAt: timestamp("access_expires_at", { withTimezone: true }).notNull(),
    refreshExpiresAt: timestamp("refresh_expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("oauth_tokens_client_idx").on(t.clientId)],
);
