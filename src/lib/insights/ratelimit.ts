import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { Ratelimit } from "@upstash/ratelimit";
import { getRedis } from "@/lib/redis";
import { InsightsError } from "./errors";

export const WRITE_LIMIT_PER_MINUTE = 60;

let limiter: Ratelimit | null | undefined;
const devBuckets = new Map<string, { startedAt: number; count: number }>();

function getLimiter(): Ratelimit | null {
  if (limiter === undefined) {
    limiter = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
      ? new Ratelimit({ redis: getRedis(), limiter: Ratelimit.slidingWindow(WRITE_LIMIT_PER_MINUTE, "1 m"), prefix: "aurozen:insights" })
      : null;
  }
  return limiter;
}

/** Same trusted-IP rule as the lead form: on Vercel, the last x-forwarded-for entry is set by the platform. */
export function getClientIp(request: Request): string | null {
  if (process.env.NODE_ENV !== "production") return "development";
  if (process.env.VERCEL !== "1") return null;
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return ip && isIP(ip) ? ip : null;
}

export const hashIp = (ip: string | null) => (ip ? createHash("sha256").update(ip).digest("hex").slice(0, 32) : null);

/**
 * 60 write requests per minute per IP, shared across all Vercel instances through Upstash.
 * Runs before the token check, so token guessing is rate-limited too.
 * Fails closed on Vercel (production and preview) if Upstash is not configured;
 * off Vercel (local dev or a local production build) it falls back to an in-memory limiter.
 */
export async function enforceWriteRateLimit(request: Request): Promise<void> {
  const ip = getClientIp(request);
  const key = hashIp(ip) ?? "unknown";
  const l = getLimiter();
  if (l) {
    const result = await l.limit(key);
    if (!result.success) throw new InsightsError("rate_limited", "Too many requests. Try again in a minute.");
    return;
  }
  if (process.env.VERCEL === "1") {
    throw new InsightsError("service_unavailable", "Rate limiting is not configured");
  }
  const now = Date.now();
  const bucket = devBuckets.get(key);
  if (!bucket || now - bucket.startedAt >= 60_000) {
    devBuckets.set(key, { startedAt: now, count: 1 });
    return;
  }
  if (bucket.count >= WRITE_LIMIT_PER_MINUTE) throw new InsightsError("rate_limited", "Too many requests. Try again in a minute.");
  bucket.count += 1;
}

export const APPROVE_LIMIT_PER_MINUTE = 10;

let approveLimiter: Ratelimit | null | undefined;
const approveBuckets = new Map<string, { startedAt: number; count: number }>();

/**
 * Stricter limit for the "approve this connection" step, where someone could try to guess the admin token:
 * 10 attempts a minute per IP. Same fail-closed rule on Vercel as the write limit.
 */
export async function enforceApproveRateLimit(request: Request): Promise<void> {
  const key = hashIp(getClientIp(request)) ?? "unknown";
  if (approveLimiter === undefined) {
    approveLimiter = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
      ? new Ratelimit({ redis: getRedis(), limiter: Ratelimit.slidingWindow(APPROVE_LIMIT_PER_MINUTE, "1 m"), prefix: "aurozen:insights:approve" })
      : null;
  }
  if (approveLimiter) {
    const result = await approveLimiter.limit(key);
    if (!result.success) throw new InsightsError("rate_limited", "Too many attempts. Try again in a minute.");
    return;
  }
  if (process.env.VERCEL === "1") throw new InsightsError("service_unavailable", "Rate limiting is not configured");
  const now = Date.now();
  const bucket = approveBuckets.get(key);
  if (!bucket || now - bucket.startedAt >= 60_000) {
    approveBuckets.set(key, { startedAt: now, count: 1 });
    return;
  }
  if (bucket.count >= APPROVE_LIMIT_PER_MINUTE) throw new InsightsError("rate_limited", "Too many attempts. Try again in a minute.");
  bucket.count += 1;
}
