import { createHash, timingSafeEqual } from "node:crypto";

/** Minimum length for INSIGHTS_ADMIN_TOKEN. Shorter tokens are treated as "not configured". */
export const MIN_TOKEN_LENGTH = 32;

const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();

/**
 * Constant-time check of a bearer token against the configured secret.
 * Both sides are hashed first so the comparison never leaks the secret's length.
 * Never logs or returns the token.
 */
export function isValidAdminToken(presented: string | null | undefined, expected = process.env.INSIGHTS_ADMIN_TOKEN): boolean {
  if (!expected || expected.length < MIN_TOKEN_LENGTH) return false;
  if (typeof presented !== "string" || presented.length === 0 || presented.length > 1024) return false;
  return timingSafeEqual(digest(presented), digest(expected));
}

/** Extracts the token from an "Authorization: Bearer <token>" header value. */
export function bearerToken(header: string | null | undefined): string | null {
  if (!header) return null;
  const m = /^Bearer[ ]+([^\s]+)\s*$/i.exec(header);
  return m ? m[1] : null;
}

/**
 * The single place that decides whether a request may write.
 * OAuth for /api/mcp can be added later by swapping what this verifies,
 * without touching the service layer.
 */
export function isAuthorizedRequest(request: Request): boolean {
  return isValidAdminToken(bearerToken(request.headers.get("authorization")));
}
