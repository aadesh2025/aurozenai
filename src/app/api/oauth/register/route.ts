import { errorResponse } from "@/lib/insights/http";
import { registerClient } from "@/lib/insights/oauth";
import { corsPreflight, oauthErrorResponse, oauthJson, readOAuthBody } from "@/lib/insights/oauth-http";
import { enforceWriteRateLimit } from "@/lib/insights/ratelimit";

export const dynamic = "force-dynamic";

/** POST /api/oauth/register: an MCP client registers itself (RFC 7591). It gets no access until the owner approves it. */
export async function POST(request: Request) {
  try {
    await enforceWriteRateLimit(request);
  } catch (error) {
    return errorResponse(error);
  }
  try {
    return oauthJson(await registerClient(await readOAuthBody(request)), 201);
  } catch (error) {
    return oauthErrorResponse(error);
  }
}
export const OPTIONS = corsPreflight;
