import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { completeSchedule, rescheduleSchedule } from "@/lib/server/repo";
import { nowFor } from "@/lib/server/session";

export const PATCH = route<{ id: string }>(async (req, s, { id }) => {
  const input = await body(req, z.object({ action: z.enum(["dismiss", "snooze"]), days: z.number().min(0.01).max(60).optional() }));
  if (input.action === "dismiss") completeSchedule(s.profile.id, id, null, "dismissed");
  else rescheduleSchedule(s.profile.id, id, new Date(nowFor(s.user.id).getTime() + (input.days ?? 1) * 864e5).toISOString());
  return { ok: true };
});
