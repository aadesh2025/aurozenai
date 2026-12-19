import { errorResponse, json, readJson, unauthorized } from "@/lib/insights/http";
import { isValidAdminToken } from "@/lib/insights/auth";
import { InsightsError } from "@/lib/insights/errors";
import { issueAuthorizationRedirect, OAuthError, validateAuthorizeRequest } from "@/lib/insights/oauth";
import { issuerOrigin } from "@/lib/insights/oauth-http";
import { enforceApproveRateLimit } from "@/lib/insights/ratelimit";

export const dynamic = "force-dynamic";

const FIELDS = ["client_id", "redirect_uri", "response_type", "code_challenge", "code_challenge_method", "state"] as const;

/**
 * POST /api/oauth/approve: the owner approves a connection by entering the admin token on /oauth/authorize.
 * Same-origin only, 10 attempts a minute per IP. Returns { redirect } for the page to navigate to.
 * The token is never logged or echoed.
 */
export async function POST(request: Request) {
  try {
    await enforceApproveRateLimit(request);
    const origin = request.headers.get("origin");
    if (origin && origin !== issuerOrigin(request)) throw new InsightsError("unauthorized", "Unauthorized");
    const body = (await readJson(request, 16 * 1024)) as Record<string, unknown>;
    if (typeof body.passcode !== "string" || !isValidAdminToken(body.passcode)) throw unauthorized();
    const params = Object.fromEntries(FIELDS.map((k) => [k, typeof body[k] === "string" ? (body[k] as string) : undefined]));
    const authorizeRequest = await validateAuthorizeRequest(params);
    return json({ redirect: await issueAuthorizationRedirect(authorizeRequest) });
  } catch (error) {
    if (error instanceof OAuthError) return json({ error: { code: "invalid_request", message: error.description } }, 400);
    return errorResponse(error);
  }
}
