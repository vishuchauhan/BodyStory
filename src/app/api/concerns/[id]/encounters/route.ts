import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { addEvidence, addSchedule, attachDocument, getBundle, getDocument, relate } from "@/lib/server/repo";
import { tx } from "@/lib/server/db";
import { nowFor } from "@/lib/server/session";
import { analyze } from "@/lib/engine/gaps";
import { EncounterContent } from "@/lib/domain";

const Input = z.object({
  encounter: EncounterContent,
  sourceType: z.enum(["patient_recollection", "clinical_document"]),
  originalText: z.string().max(20000).nullable(),
  documentId: z.string().nullable().default(null),
  items: z.object({
    assessment: z.string().trim().max(500).nullable().default(null),
    management: z.array(z.string().trim().min(1).max(500)).max(10).default([]),
    recoveryExpectation: z.string().trim().max(500).nullable().default(null),
    followUp: z.string().trim().max(500).nullable().default(null),
    reassessment: z.string().trim().max(500).nullable().default(null),
  }),
  questions: z.array(z.string().trim().min(1).max(500)).max(10).default([]),
  followUpReminder: z.object({ inDays: z.number().min(0.01).max(180), label: z.string().max(120) }).nullable().default(null),
});

export const POST = route<{ id: string }>(async (req, s, { id }) => {
  const input = await body(req, Input);
  const now = nowFor(s.user.id).toISOString();
  const occurred = input.encounter.date ? `${input.encounter.date}T12:00:00.000Z` : null;
  // Only a supplied document can make items "document-supported"; otherwise they stay recollection.
  const sourceType = input.documentId ? input.sourceType : "patient_recollection";
  const result = tx(() => {
    const before = getBundle(s.profile.id, id);
    const base = { sourceType, recordedAt: now, occurredAt: occurred, author: s.profile.name, documentId: input.documentId } as const;
    const enc = addEvidence(s.profile.id, id, { ...base, kind: "encounter", content: input.encounter, originalText: input.originalText, uncertainty: input.encounter.date ? null : "Visit date not recorded" });
    const created: string[] = [enc.id];
    const child = (kind: "assessment" | "management" | "recovery_expectation" | "follow_up" | "reassessment", text: string | null, rel: "assessed_during" | "recommended_during" | "expected_after" | "follow_up_from") => {
      if (!text) return null;
      const e = addEvidence(s.profile.id, id, { ...base, kind, content: { text }, uncertainty: sourceType === "patient_recollection" ? "As remembered by the patient" : null });
      relate(id, e.id, enc.id, rel);
      created.push(e.id);
      return e;
    };
    child("assessment", input.items.assessment, "assessed_during");
    for (const m of input.items.management) child("management", m, "recommended_during");
    child("recovery_expectation", input.items.recoveryExpectation, "expected_after");
    const fu = child("follow_up", input.items.followUp, "follow_up_from");
    child("reassessment", input.items.reassessment, "follow_up_from");
    const firstObs = before.evidence.find((e) => e.kind === "observation");
    if (firstObs) relate(id, enc.id, firstObs.id, "discusses");
    if (input.documentId) {
      const doc = getDocument(s.profile.id, input.documentId);
      attachDocument(s.profile.id, input.documentId, id);
      const d = addEvidence(s.profile.id, id, { kind: "document", sourceType: "clinical_document", content: { documentId: doc.id, filename: doc.filename, label: null }, documentId: doc.id, recordedAt: now, occurredAt: occurred, author: s.profile.name });
      relate(id, d.id, enc.id, "supports");
    }
    for (const q of input.questions) {
      const qe = addEvidence(s.profile.id, id, { kind: "question", sourceType: "patient_observation", content: { text: q, status: "open", origin: "user", answer: null }, recordedAt: now, occurredAt: now, author: s.profile.name });
      relate(id, qe.id, enc.id, "about");
    }
    if (input.followUpReminder) {
      addSchedule(s.profile.id, id, { dueAt: new Date(new Date(now).getTime() + input.followUpReminder.inDays * 864e5).toISOString(), basis: fu ? "clinician_instruction" : "user_selected", basisEvidenceId: fu?.id ?? null, label: input.followUpReminder.label, createdAt: now });
    }
    return { encounterId: enc.id, created };
  });
  const b = getBundle(s.profile.id, id);
  return { ...result, analysis: analyze(b, nowFor(s.user.id)) };
});
