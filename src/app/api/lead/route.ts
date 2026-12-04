import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { SITE } from "@/lib/site";

const MAX_BODY_BYTES = 8 * 1024;
const MAX_MESSAGE_LENGTH = 4_000;
const ALLOWED_FORMS = new Set(["contact", "start-project", "support"]);
const ALLOWED_FIELDS = new Set(["form", "website", "name", "email", "message"]);
const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const hasRateLimitConfig = Boolean(upstashUrl || upstashToken);
const distributedLimiter = upstashUrl && upstashToken
  ? new Ratelimit({
      redis: new Redis({ url: upstashUrl, token: upstashToken }),
      limiter: Ratelimit.slidingWindow(5, "1 m"),
      prefix: "aurozen:lead",
    })
  : null;
const developmentBuckets = new Map<string, { startedAt: number; count: number }>();

type BodyResult = { ok: true; value: unknown } | { ok: false; status: number; error: string };
type PayloadResult =
  | { ok: true; honeypot: true }
  | { ok: true; honeypot: false; form: string; fields: Record<string, string> }
  | { ok: false; status: number; error: string };

const json = (body: Record<string, unknown>, status = 200, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
}[c] ?? c));
const errorName = (error: unknown) => error instanceof Error ? error.name : "UnknownError";

function getTrustedClientIp(request: Request): string | null {
  if (process.env.NODE_ENV !== "production") return "development";
  if (process.env.VERCEL !== "1") return null;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return ip && isIP(ip) ? ip : null;
}

async function checkRateLimit(ip: string): Promise<{ allowed: boolean; retryAfter: number }> {
  const identifier = createHash("sha256").update(ip).digest("hex");
  if (distributedLimiter) {
    const result = await distributedLimiter.limit(identifier);
    return {
      allowed: result.success,
      retryAfter: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    };
  }
  if (hasRateLimitConfig || process.env.NODE_ENV === "production") {
    throw new Error("Distributed lead rate limiting is not configured");
  }

  const now = Date.now();
  if (developmentBuckets.size > 1_000) {
    for (const [key, bucket] of developmentBuckets) {
      if (now - bucket.startedAt >= 60_000) developmentBuckets.delete(key);
    }
  }
  const bucket = developmentBuckets.get(identifier);
  if (!bucket || now - bucket.startedAt >= 60_000) {
    developmentBuckets.set(identifier, { startedAt: now, count: 1 });
    return { allowed: true, retryAfter: 60 };
  }
  if (bucket.count >= 5) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((60_000 - (now - bucket.startedAt)) / 1000)) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfter: Math.max(1, Math.ceil((60_000 - (now - bucket.startedAt)) / 1000)) };
}

async function readJsonBody(request: Request): Promise<BodyResult> {
  const reader = request.body?.getReader();
  if (!reader) return { ok: false, status: 400, error: "Request body is required" };

  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413, error: "Request body is too large" };
      }
      chunks.push(value);
    }

    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { ok: true, value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON request body" };
  } finally {
    reader.releaseLock();
  }
}

function validatePayload(value: unknown): PayloadResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, status: 422, error: "A JSON object is required" };
  }
  const body = value as Record<string, unknown>;
  if (typeof body.website !== "string") {
    return { ok: false, status: 422, error: "Invalid request fields" };
  }
  if (body.website.trim()) return { ok: true, honeypot: true };
  if (Object.keys(body).some((key) => !ALLOWED_FIELDS.has(key))) {
    return { ok: false, status: 422, error: "Invalid request fields" };
  }
  if (typeof body.form !== "string" || !ALLOWED_FORMS.has(body.form)) {
    return { ok: false, status: 422, error: "Invalid form type" };
  }
  if (typeof body.name !== "string" || typeof body.email !== "string" || typeof body.message !== "string") {
    return { ok: false, status: 422, error: "Name, email, and message are required" };
  }

  const name = body.name.trim();
  const email = body.email.trim();
  const message = body.message.trim();
  if (!name || name.length > 200 || !message || message.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, status: 422, error: "Name or message is invalid" };
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, status: 422, error: "A valid email is required" };
  }

  return { ok: true, honeypot: false, form: body.form, fields: { name, email, message } };
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return json({ ok: false, error: "Content-Type must be application/json" }, 415);
  }
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    if (!/^\d+$/.test(contentLength)) return json({ ok: false, error: "Invalid Content-Length" }, 400);
    if (Number(contentLength) > MAX_BODY_BYTES) return json({ ok: false, error: "Request body is too large" }, 413);
  }

  const ip = getTrustedClientIp(request);
  if (!ip) {
    console.error("[lead] trusted client IP is unavailable");
    return json({ ok: false, error: "Lead intake is temporarily unavailable. Please email us directly." }, 503);
  }
  try {
    const limit = await checkRateLimit(ip);
    if (!limit.allowed) {
      return json(
        { ok: false, error: "Too many requests. Please try again shortly." },
        429,
        { "Retry-After": String(limit.retryAfter) },
      );
    }
  } catch (error) {
    console.error("[lead] rate limiter unavailable", errorName(error));
    return json({ ok: false, error: "Lead intake is temporarily unavailable. Please email us directly." }, 503);
  }

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return json({ ok: false, error: parsed.error }, parsed.status);
  const validated = validatePayload(parsed.value);
  if (!validated.ok) return json({ ok: false, error: validated.error }, validated.status);
  if (validated.honeypot) return json({ ok: true });

  const { form, fields } = validated;
  const payload = { form, receivedAt: new Date().toISOString(), fields };
  const user = process.env.GMAIL_USER ?? "aurozenai@gmail.com";
  let delivered = false;

  const pass = process.env.GMAIL_APP_PASSWORD;
  if (pass) {
    try {
      const transport = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
        connectionTimeout: 8_000,
        greetingTimeout: 8_000,
        socketTimeout: 8_000,
      });
      const rows = Object.entries(fields).map(([key, value]) => `<tr><td style="padding:4px 12px 4px 0"><b>${escapeHtml(key)}</b></td><td>${escapeHtml(value).replace(/\n/g, "<br>")}</td></tr>`).join("");
      await transport.sendMail({
        from: `AUROZEN AI Website <${user}>`,
        to: user,
        replyTo: fields.email,
        subject: `[AUROZEN AI] New ${form} inquiry from ${oneLine(fields.name)}`,
        html: `<table>${rows}</table>`,
        text: Object.entries(fields).map(([key, value]) => `${key}: ${value}`).join("\n"),
      });
      delivered = true;
    } catch (error) {
      console.error("[lead] gmail delivery failed", errorName(error));
    }
  }

  if (!delivered) {
    const subject = `[AUROZEN AI] New ${form} inquiry from ${oneLine(fields.name)}`;
    const key = process.env.WEB3FORMS_KEY;
    const body = JSON.stringify({ ...fields, _subject: subject, _template: "table", _captcha: "false" });
    try {
      const response = key
        ? await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json" },
            body: JSON.stringify({ access_key: key, subject, from_name: "AUROZEN AI Website", replyto: fields.email, ...fields }),
            signal: AbortSignal.timeout(8_000),
          })
        : await fetch(`https://formsubmit.co/ajax/${user}`, {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json", origin: SITE.url, referer: `${SITE.url}/` },
            body,
            signal: AbortSignal.timeout(8_000),
          });
      const result = await response.json().catch(() => null) as { success?: boolean | string } | null;
      if (response.ok && (result?.success === true || result?.success === "true")) delivered = true;
      else console.error("[lead] relay rejected the request", response.status);
    } catch (error) {
      console.error("[lead] relay request failed", errorName(error));
    }
  }

  const hook = process.env.LEAD_WEBHOOK_URL;
  if (hook) {
    try {
      const response = await fetch(hook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8_000),
      });
      if (response.ok) delivered = true;
      else console.error("[lead] webhook rejected the request", response.status);
    } catch (error) {
      console.error("[lead] webhook request failed", errorName(error));
    }
  }

  if (!delivered && process.env.NODE_ENV !== "production") {
    try {
      const directory = path.join(process.cwd(), "leads");
      await mkdir(directory, { recursive: true });
      await appendFile(path.join(directory, "leads.jsonl"), JSON.stringify(payload) + "\n");
      delivered = true;
    } catch (error) {
      console.error("[lead] development file fallback failed", errorName(error));
    }
  }

  if (!delivered) {
    console.error("[lead] no delivery channel accepted the request");
    return json({ ok: false, error: `Could not deliver your message. Please email ${user} directly.` }, 503);
  }
  return json({ ok: true });
}
