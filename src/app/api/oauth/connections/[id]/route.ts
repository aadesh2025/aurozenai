import { handle, json, requireAdmin } from "@/lib/insights/http";
import { revokeConnection } from "@/lib/insights/oauth";

export const dynamic = "force-dynamic";

/** DELETE /api/oauth/connections/<id>: disconnect one app (admin token required). */
export const DELETE = handle(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin(request, "api");
  await revokeConnection((await params).id);
  return json({ revoked: true });
});
