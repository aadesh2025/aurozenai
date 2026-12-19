import { handle, json, requireAdmin } from "@/lib/insights/http";
import { listConnections, revokeAllConnections } from "@/lib/insights/oauth";

export const dynamic = "force-dynamic";

/** GET /api/oauth/connections: the connected apps (admin token required). */
export const GET = handle(async (request: Request) => {
  await requireAdmin(request, "api");
  return json({ connections: await listConnections() });
});

/** DELETE /api/oauth/connections: disconnect every app at once. */
export const DELETE = handle(async (request: Request) => {
  await requireAdmin(request, "api");
  return json({ revoked: await revokeAllConnections() });
});
