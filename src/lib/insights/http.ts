import "server-only";
import { isAuthorizedRequest } from "./auth";
import { InsightsError, toPublicError } from "./errors";
import { enforceWriteRateLimit, getClientIp } from "./ratelimit";
import type { ActorContext } from "./service";

const NO_STORE = { "Cache-Control": "no-store" };
export const MAX_JSON_BYTES = 1024 * 1024;

export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: NO_STORE });

/** Every error leaves the API as { error: { code, message } }, with no stack trace or internals. */
export function errorResponse(error: unknown): Response {
  const e = toPublicError(error);
  const headers: Record<string, string> = { ...NO_STORE };
  if (e.code === "unauthorized") headers["WWW-Authenticate"] = 'Bearer realm="insights"';
  if (e.code === "rate_limited") headers["Retry-After"] = "60";
  return Response.json({ error: { code: e.code, message: e.message } }, { status: e.status, headers });
}

export const unauthorized = () => new InsightsError("unauthorized", "Unauthorized");

/**
 * Guard for anything that writes or reveals drafts:
 * 1) rate limit (60/min/IP, before the token so guessing is limited too), 2) bearer token.
 */
export async function requireAdmin(request: Request, actor: ActorContext["actor"]): Promise<ActorContext> {
  await enforceWriteRateLimit(request);
  if (!isAuthorizedRequest(request)) throw unauthorized();
  return { actor, ip: getClientIp(request) };
}

export const hasAuthHeader = (request: Request) => request.headers.has("authorization");

export async function readJson(request: Request, maxBytes = MAX_JSON_BYTES): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json")) throw new InsightsError("unsupported_media_type", "Send JSON with Content-Type: application/json");
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) throw new InsightsError("payload_too_large", "Request body is too large");
  const text = await request.text();
  if (Buffer.byteLength(text) > maxBytes) throw new InsightsError("payload_too_large", "Request body is too large");
  try {
    return JSON.parse(text);
  } catch {
    throw new InsightsError("bad_request", "Body is not valid JSON");
  }
}

/** Wraps a route handler so any thrown error becomes the standard error JSON. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
