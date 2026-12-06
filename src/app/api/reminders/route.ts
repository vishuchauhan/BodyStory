import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { listSchedules, markNotified } from "@/lib/server/repo";
import { nowFor } from "@/lib/server/session";

/** In-app reminders: check-ins that are due at the (possibly simulated) current time. */
export const GET = route(async (_req, s) => {
  const now = nowFor(s.user.id);
  const due = listSchedules(s.profile.id).filter((x) => x.status === "scheduled" && new Date(x.dueAt) <= now);
  return { now: now.toISOString(), due };
});

export const POST = route(async (req, s) => {
  const { ids } = await body(req, z.object({ ids: z.array(z.string()).max(50) }));
  markNotified(s.profile.id, ids);
  return { ok: true };
});
