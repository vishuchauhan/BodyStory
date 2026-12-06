import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { addSchedule } from "@/lib/server/repo";
import { nowFor } from "@/lib/server/session";

export const POST = route<{ id: string }>(async (req, s, { id }) => {
  const input = await body(req, z.object({
    inDays: z.number().min(0.01).max(120),
    label: z.string().trim().min(1).max(120),
    basis: z.enum(["clinician_instruction", "user_selected"]).default("user_selected"),
    basisEvidenceId: z.string().nullable().default(null),
  }));
  const now = nowFor(s.user.id);
  // A reminder only counts as clinician-based when tied to a recorded follow-up instruction.
  const sch = addSchedule(s.profile.id, id, { dueAt: new Date(now.getTime() + input.inDays * 864e5).toISOString(), basis: input.basisEvidenceId ? input.basis : "user_selected", basisEvidenceId: input.basisEvidenceId, label: input.label, createdAt: now.toISOString() });
  return { schedule: sch };
});
