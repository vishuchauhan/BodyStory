import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { addEvidence, getBundle, relate } from "@/lib/server/repo";
import { ObservationContent } from "@/lib/domain";
import { nowFor } from "@/lib/server/session";

const Input = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("observation"), content: ObservationContent, originalText: z.string().max(2000).nullable().default(null) }),
  z.object({ kind: z.literal("question"), text: z.string().trim().min(1).max(500) }),
  z.object({ kind: z.literal("note"), text: z.string().trim().min(1).max(2000) }),
  z.object({ kind: z.literal("assumption"), text: z.string().trim().min(1).max(300) }),
]);

export const POST = route<{ id: string }>(async (req, s, { id }) => {
  const input = await body(req, Input);
  const now = nowFor(s.user.id).toISOString();
  const b = getBundle(s.profile.id, id);
  const base = { sourceType: "patient_observation" as const, recordedAt: now, occurredAt: now, author: s.profile.name };
  if (input.kind === "observation") {
    const e = addEvidence(s.profile.id, id, { ...base, kind: "observation", content: input.content, originalText: input.originalText });
    const first = b.evidence.find((x) => x.kind === "observation");
    if (first) relate(id, e.id, first.id, "differs_from");
    return { id: e.id };
  }
  if (input.kind === "question") return { id: addEvidence(s.profile.id, id, { ...base, kind: "question", content: { text: input.text, status: "open", origin: "user", answer: null } }).id };
  if (input.kind === "assumption") return { id: addEvidence(s.profile.id, id, { ...base, kind: "assumption", content: { text: input.text } }).id };
  return { id: addEvidence(s.profile.id, id, { ...base, kind: "note", content: { text: input.text } }).id };
});
