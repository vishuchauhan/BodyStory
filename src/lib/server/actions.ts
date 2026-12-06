import "server-only";
// Shared write paths used by both the page flows and the Companion's controlled actions,
// so every route produces identical, profile-scoped evidence.
import { z } from "zod";
import { addEvidence, addSchedule, attachDocument, completeSchedule, getBundle, getDocument, getSchedule, relate } from "./repo";
import { tx } from "./db";
import { HttpError, nowFor, type Session } from "./session";
import { analyze } from "../engine/gaps";
import { ChangeStatus, CheckinContent, EncounterContent } from "../domain";
import { interpretCheckin } from "../ai/service";

export const EncounterInput = z.object({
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
export type EncounterInput = z.infer<typeof EncounterInput>;

export function saveEncounter(s: Session, id: string, input: EncounterInput) {
  const now = nowFor(s.user.id).toISOString();
  const occurred = input.encounter.date ? `${input.encounter.date}T12:00:00.000Z` : null;
  // Only a supplied document can make items "document-supported"; otherwise they stay recollection.
  const sourceType = input.documentId ? input.sourceType : "patient_recollection";
  return tx(() => {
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
}

export const CheckinInput = z.object({
  concernId: z.string(),
  scheduleId: z.string().nullable().default(null),
  checkin: CheckinContent.omit({ interpreted: true }),
  nextInDays: z.number().min(1).max(90).nullable().default(null),
});
export type CheckinInput = z.infer<typeof CheckinInput>;

export async function saveCheckin(s: Session, input: CheckinInput) {
  const now = nowFor(s.user.id).toISOString();
  if (input.scheduleId) {
    const sch = getSchedule(s.profile.id, input.scheduleId);
    if (sch.concernId !== input.concernId) throw new HttpError(400, "Check-in doesn't belong to this story");
  }
  const free = [input.checkin.note, input.checkin.newObservations].filter(Boolean).join(". ");
  let interpreted = null;
  if (free) {
    const r = await interpretCheckin(free);
    const signals = r.data.textSignals.filter((x): x is ChangeStatus => ChangeStatus.safeParse(x).success);
    const st = input.checkin.status;
    const conflict = (st === "improving" && (signals.includes("worsening") || r.data.newObservationMentioned)) || (st === "unchanged" && signals.includes("worsening")) || (st === "worsening" && signals.includes("improving") && !signals.includes("worsening"));
    interpreted = { textSignals: signals, newObservationMentioned: r.data.newObservationMentioned, conflict, engine: r.engine };
  }
  const before = getBundle(s.profile.id, input.concernId);
  const e = addEvidence(s.profile.id, input.concernId, {
    kind: "checkin", sourceType: "patient_observation", content: { ...input.checkin, interpreted }, originalText: free || null,
    recordedAt: now, occurredAt: now, author: s.profile.name,
    uncertainty: interpreted?.conflict ? "Selected answer and written words differ" : input.checkin.status === "uncertain" ? "Person unsure" : null,
  });
  const latestMgmt = [...before.evidence].reverse().find((x) => x.kind === "management");
  if (latestMgmt) relate(input.concernId, e.id, latestMgmt.id, "follows");
  const firstObs = before.evidence.find((x) => x.kind === "observation");
  if (firstObs && (input.checkin.status === "worsening" || input.checkin.newObservations)) relate(input.concernId, e.id, firstObs.id, "differs_from");
  if (input.checkin.remember) addEvidence(s.profile.id, input.concernId, { kind: "question", sourceType: "patient_observation", content: { text: input.checkin.remember, status: "open", origin: "user", answer: null }, recordedAt: now, occurredAt: now, author: s.profile.name });
  if (input.scheduleId) completeSchedule(s.profile.id, input.scheduleId, e.id);
  if (input.nextInDays) addSchedule(s.profile.id, input.concernId, { dueAt: new Date(new Date(now).getTime() + input.nextInDays * 864e5).toISOString(), basis: "user_selected", label: `Check in: ${before.concern.title}`, createdAt: now });
  const a = analyze(getBundle(s.profile.id, input.concernId), nowFor(s.user.id));
  return { checkinId: e.id, interpreted, safety: a.safety, headline: a.headline, conflicts: a.recovery.conflicts.filter((c) => c.evidenceId === e.id) };
}
