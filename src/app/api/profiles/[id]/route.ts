import { route } from "@/lib/server/http";
import { deleteProfile } from "@/lib/server/repo";

export const DELETE = route<{ id: string }>(async (_req, s, { id }) => {
  deleteProfile(s.user.id, id);
  return { deleted: true };
});
