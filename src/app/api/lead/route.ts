import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { Ratelimit } from "@upstash/ratelimit";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { EMAILS, isLeadForm, LEAD_FORMS, type LeadForm } from "@/lib/emails";
import { getRedis } from "@/lib/redis";
import { SERVICE_OPTIONS, SITE } from "@/lib/site";

const MAX_BODY_BYTES = 8 * 1024;
const MAX_MESSAGE_LENGTH = 4_000;
const ALLOWED_FIELDS = new Set(["form", "website", "name", "email", "service", "message"]);
const ALLOWED_SERVICES = new Set(SERVICE_OPTIONS);
const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const hasRateLimitConfig = Boolean(upstashUrl || upstashToken);
const distributedLimiter = upstashUrl && upstashToken
  ? new Ratelimit({
      redis: getRedis(),
      limiter: Ratelimit.slidingWindow(5, "1 m"),
      prefix: "aurozen:lead",
    })
  : null;
const developmentBuckets = new Map<string, { startedAt: number; count: number }>();

type BodyResult = { ok: true; value: unknown } | { ok: false; status: number; error: string };
type PayloadResult =
  | { ok: true; honeypot: true }
  | { ok: true; honeypot: false; form: LeadForm; fields: { name: string; email: string; service?: string; message: string } }
  | { ok: false; status: number; error: string };

const json = (body: Record<string, unknown>, status = 200, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const isValidEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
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
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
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
  if (!isLeadForm(body.form)) {
    return { ok: false, status: 422, error: "Invalid form type" };
  }
  if (typeof body.name !== "string" || typeof body.email !== "string" || typeof body.message !== "string") {
    return { ok: false, status: 422, error: "Name, email, and message are required" };
  }

  const name = oneLine(body.name);
  const email = body.email.trim();
  const message = body.message.trim();
  if (!name || name.length > 200 || !message || message.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, status: 422, error: "Name or message is invalid" };
  }
  if (email.length > 254 || !isValidEmail(email)) {
    return { ok: false, status: 422, error: "A valid email is required" };
  }
  if (body.service !== undefined && (typeof body.service !== "string" || (body.service && !ALLOWED_SERVICES.has(body.service)))) {
    return { ok: false, status: 422, error: "Invalid service selection" };
  }

  return {
    ok: true,
    honeypot: false,
    form: body.form,
    fields: { name, email, ...(typeof body.service === "string" && body.service ? { service: body.service } : {}), message },
  };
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
  const recipient = LEAD_FORMS[form].recipient;
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPortValue = process.env.SMTP_PORT?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPassword = process.env.SMTP_PASSWORD;
  const smtpFromEmail = process.env.SMTP_FROM_EMAIL?.trim();
  const smtpFromName = process.env.SMTP_FROM_NAME?.trim();
  const missingConfig = [
    ["SMTP_HOST", smtpHost],
    ["SMTP_PORT", smtpPortValue],
    ["SMTP_USER", smtpUser],
    ["SMTP_PASSWORD", smtpPassword],
    ["SMTP_FROM_EMAIL", smtpFromEmail],
    ["SMTP_FROM_NAME", smtpFromName],
  ].filter(([, value]) => !value).map(([name]) => name);

  if (missingConfig.length) {
    console.error("[lead] SMTP configuration missing", missingConfig);
    return json({ ok: false, error: "Email delivery is not configured. Please email us directly.", contactEmail: recipient }, 503);
  }

  const smtpPort = Number(smtpPortValue);
  if (
    !smtpHost ||
    smtpHost.toLowerCase() !== "smtp.hostinger.com" ||
    !Number.isInteger(smtpPort) ||
    (smtpPort !== 465 && smtpPort !== 587) ||
    !smtpUser ||
    smtpUser.toLowerCase() !== EMAILS.founder ||
    !smtpPassword ||
    !smtpFromEmail ||
    smtpFromEmail.toLowerCase() !== EMAILS.founder ||
    !smtpFromName ||
    /[\r\n]/.test(smtpFromName)
  ) {
    console.error("[lead] SMTP configuration is invalid");
    return json({ ok: false, error: "Email delivery is not configured correctly. Please email us directly.", contactEmail: recipient }, 503);
  }

  const transport = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    ...(smtpPort === 587 ? { requireTLS: true } : {}),
    auth: { user: smtpUser, pass: smtpPassword },
    tls: { minVersion: "TLSv1.2" },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 8_000,
  });
  const receivedAt = new Date();
  const receivedAtText = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "long",
    timeZone: "UTC",
  }).format(receivedAt);
  const formDetails = LEAD_FORMS[form];
  const safeName = oneLine(fields.name).slice(0, 200);
  const messageHtml = escapeHtml(fields.message).replace(/\n/g, "<br>");
  const notificationText = [
    "AUROZEN AI — New website enquiry",
    `Submission type: ${formDetails.label}`,
    `Name: ${fields.name}`,
    `Contact email: ${fields.email}`,
    ...(fields.service ? [`Service: ${fields.service}`] : []),
    `Received (UTC): ${receivedAt.toISOString()} (${receivedAtText})`,
    "",
    fields.message,
  ].join("\n");
  const notificationHtml = `
    <div style="max-width:640px;margin:0 auto;padding:24px;font-family:Arial,sans-serif;color:#171723">
      <div style="padding:20px 24px;background:#11111a;color:#fff;border-radius:12px">
        <p style="margin:0;color:#c5baff;font-size:12px;letter-spacing:1px">AUROZEN AI</p>
        <h1 style="margin:10px 0 0;font-size:22px">New ${escapeHtml(formDetails.label)}</h1>
      </div>
      <table style="width:100%;margin-top:20px;border-collapse:collapse">
        <tbody>
          <tr><th align="left" style="padding:10px;border-bottom:1px solid #e8e8ef">Name</th><td style="padding:10px;border-bottom:1px solid #e8e8ef">${escapeHtml(fields.name)}</td></tr>
          <tr><th align="left" style="padding:10px;border-bottom:1px solid #e8e8ef">Contact email</th><td style="padding:10px;border-bottom:1px solid #e8e8ef">${escapeHtml(fields.email)}</td></tr>
          ${fields.service ? `<tr><th align="left" style="padding:10px;border-bottom:1px solid #e8e8ef">Service</th><td style="padding:10px;border-bottom:1px solid #e8e8ef">${escapeHtml(fields.service)}</td></tr>` : ""}
          <tr><th align="left" style="padding:10px;border-bottom:1px solid #e8e8ef">Submission type</th><td style="padding:10px;border-bottom:1px solid #e8e8ef">${escapeHtml(formDetails.label)}</td></tr>
          <tr><th align="left" style="padding:10px;border-bottom:1px solid #e8e8ef">Received (UTC)</th><td style="padding:10px;border-bottom:1px solid #e8e8ef">${escapeHtml(receivedAt.toISOString())} (${escapeHtml(receivedAtText)})</td></tr>
          <tr><th align="left" valign="top" style="padding:10px">Message</th><td style="padding:10px">${messageHtml}</td></tr>
        </tbody>
      </table>
    </div>`;
  const notificationSubject = `[AUROZEN AI] ${formDetails.subject} from ${safeName}`;

  try {
    const info = await transport.sendMail({
      from: { name: smtpFromName, address: smtpFromEmail },
      to: recipient,
      replyTo: { name: fields.name, address: fields.email },
      subject: notificationSubject,
      text: notificationText,
      html: notificationHtml,
    });
    const accepted = info.accepted.some((address) => address.toLowerCase() === recipient.toLowerCase());
    if (!accepted) throw new Error("SMTP did not accept the department recipient");
  } catch (error) {
    console.error("[lead] SMTP notification failed", errorName(error));
    return json({ ok: false, error: "We could not send your message. Please email us directly.", contactEmail: recipient }, 503);
  }

  try {
    await transport.sendMail({
      from: { name: smtpFromName, address: smtpFromEmail },
      to: fields.email,
      replyTo: recipient,
      subject: "We received your message | AUROZEN AI",
      text: `Hello ${fields.name},\n\nThank you for contacting AUROZEN AI. We received your ${formDetails.label.toLowerCase()} and will review it.\n\nIf you need to add information, reply to this email.\n\nAUROZEN AI`,
      html: `
        <div style="max-width:600px;margin:0 auto;padding:24px;font-family:Arial,sans-serif;color:#171723">
          <div style="padding:20px 24px;background:#11111a;color:#fff;border-radius:12px">
            <img src="${SITE.url}/logo-mark.png" alt="AUROZEN AI" width="140" height="140" style="display:block;width:140px;height:140px;max-width:100%;border:0;outline:none;text-decoration:none" />
            <p style="margin:0;color:#c5baff;font-size:12px;letter-spacing:1px">AUROZEN AI</p>
            <h1 style="margin:10px 0 0;font-size:22px">We received your message</h1>
          </div>
          <p style="margin-top:24px">Hello ${escapeHtml(fields.name)},</p>
          <p>Thank you for contacting AUROZEN AI. We received your ${escapeHtml(formDetails.label.toLowerCase())} and will review it.</p>
          <p>If you need to add information, reply to this email.</p>
          <p style="margin-top:28px;color:#5b5b6c">AUROZEN AI</p>
        </div>`,
    });
  } catch (error) {
    console.error("[lead] submitter confirmation failed", errorName(error));
  }

  return json({ ok: true });
}
