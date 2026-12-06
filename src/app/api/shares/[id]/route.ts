import { route } from "@/lib/server/http";
import { db } from "@/lib/server/db";
import { HttpError } from "@/lib/server/session";

export const DELETE = route<{ id: string }>(async (_req, s, { id }) => {
  const r = db().prepare(`UPDATE share_links SET revoked_at = ? WHERE id = ? AND profile_id = ? AND revoked_at IS NULL`).run(new Date().toISOString(), id, s.profile.id);
  if (!r.changes) throw new HttpError(404, "Share link not found");
  return { revoked: true };
});
