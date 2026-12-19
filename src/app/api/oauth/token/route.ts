import { errorResponse } from "@/lib/insights/http";
import { exchangeAuthorizationCode, OAuthError, refreshAccessToken } from "@/lib/insights/oauth";
import { corsPreflight, oauthErrorResponse, oauthJson, readOAuthBody, str } from "@/lib/insights/oauth-http";
import { enforceWriteRateLimit } from "@/lib/insights/ratelimit";

export const dynamic = "force-dynamic";

/** POST /api/oauth/token: trade an authorization code (with PKCE) or a refresh token for new tokens. */
export async function POST(request: Request) {
  try {
    await enforceWriteRateLimit(request);
  } catch (error) {
    return errorResponse(error);
  }
  try {
    const body = await readOAuthBody(request);
    const grant = str(body.grant_type);
    if (grant === "authorization_code") {
      return oauthJson(await exchangeAuthorizationCode({ code: str(body.code), clientId: str(body.client_id), redirectUri: str(body.redirect_uri), codeVerifier: str(body.code_verifier) }));
    }
    if (grant === "refresh_token") {
      return oauthJson(await refreshAccessToken({ refreshToken: str(body.refresh_token), clientId: str(body.client_id) }));
    }
    throw new OAuthError("unsupported_grant_type", "grant_type must be authorization_code or refresh_token");
  } catch (error) {
    return oauthErrorResponse(error);
  }
}
export const OPTIONS = corsPreflight;
