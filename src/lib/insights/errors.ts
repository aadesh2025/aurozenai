import { ZodError } from "zod";

export type ErrorCode =
  | "bad_request"
  | "validation_error"
  | "unauthorized"
  | "not_found"
  | "conflict"
  | "payload_too_large"
  | "unsupported_media_type"
  | "rate_limited"
  | "service_unavailable"
  | "internal_error";

const STATUS: Record<ErrorCode, number> = {
  bad_request: 400,
  validation_error: 422,
  unauthorized: 401,
  not_found: 404,
  conflict: 409,
  payload_too_large: 413,
  unsupported_media_type: 415,
  rate_limited: 429,
  service_unavailable: 503,
  internal_error: 500,
};

export class InsightsError extends Error {
  constructor(public code: ErrorCode, message: string) {
    super(message);
    this.name = "InsightsError";
  }
  get status() {
    return STATUS[this.code];
  }
}

/** Turns any thrown value into a safe { code, message }. Never includes stack traces or internals. */
export function toPublicError(error: unknown): InsightsError {
  if (error instanceof InsightsError) return error;
  if (error instanceof ZodError) {
    const message = error.issues
      .slice(0, 10)
      .map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message))
      .join("; ");
    return new InsightsError("validation_error", message || "Invalid input");
  }
  console.error("[insights] unexpected error:", error instanceof Error ? error.name : typeof error);
  return new InsightsError("internal_error", "Something went wrong");
}
