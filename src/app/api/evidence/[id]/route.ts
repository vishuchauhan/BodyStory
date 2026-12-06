import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { getEvidence, listRevisions, removeEvidence, reviseEvidence } from "@/lib/server/repo";

export const GET = route<{ id: string }>(async (_req, s, { id }) => ({ evidence: getEvidence(s.profile.id, id), revisions: listRevisions(s.profile.id, id) }));

export const PATCH = route<{ id: string }>(async (req, s, { id }) => {
  const input = await body(req, z.object({ content: z.record(z.string(), z.unknown()), reason: z.string().max(300).nullable().default(null) }));
  const e = getEvidence(s.profile.id, id);
  // Only simple fields that already exist on the record may be corrected.
  const allowed = Object.fromEntries(Object.entries(input.content).filter(([k, v]) => k in e.content && (typeof v === "string" || v === null || typeof v === "boolean")));
  return reviseEvidence(s.profile.id, id, { content: allowed }, input.reason);
});

export const DELETE = route<{ id: string }>(async (_req, s, { id }) => {
  removeEvidence(s.profile.id, id);
  return { deleted: true };
});
