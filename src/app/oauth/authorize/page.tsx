import type { Metadata } from "next";
import { ApproveConnection } from "@/components/insights/ApproveConnection";
import { OAuthError, validateAuthorizeRequest } from "@/lib/insights/oauth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connect an app", robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Where the owner approves a connection from claude.ai (or another MCP client). Nothing here redirects until the admin token is entered. */
export default async function Authorize({ searchParams }: { searchParams: SearchParams }) {
  const q = await searchParams;
  const params = Object.fromEntries(["client_id", "redirect_uri", "response_type", "code_challenge", "code_challenge_method", "state"].map((k) => [k, first(q[k])]));
  let req: Awaited<ReturnType<typeof validateAuthorizeRequest>> | null = null;
  let problem = "";
  try {
    req = await validateAuthorizeRequest(params);
  } catch (error) {
    if (error instanceof OAuthError) problem = `: ${error.description}`;
    else console.error("[insights] authorize page failed:", error instanceof Error ? error.name : typeof error);
  }
  const content = req ? (
    <ApproveConnection
      clientName={req.clientName}
      redirectHost={new URL(req.redirectUri).host}
      params={{ client_id: req.clientId, redirect_uri: req.redirectUri, response_type: "code", code_challenge: req.codeChallenge, code_challenge_method: "S256", state: req.state }}
    />
  ) : (
    <p role="alert" className="rounded-lg border border-line bg-surface-2 p-6 text-sm">This connection request is not valid{problem}. Start again from the app you are connecting.</p>
  );
  return (
    <main className="mx-auto max-w-md px-4 pb-24 pt-32">
      <h1 className="mb-6 text-2xl font-semibold">Connect an app</h1>
      {content}
    </main>
  );
}
