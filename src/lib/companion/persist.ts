import "server-only";
// Turns a confirmed Companion draft into evidence. The client never chooses evidence kinds or
// source types: the server maps the validated draft onto the same write paths the forms use.
import { addEvidence, addSchedule, createConcern, getConcern, relate } from "../server/repo";
import { tx } from "../server/db";
import { nowFor, type Session } from "../server/session";
import { saveCheckin, saveEncounter } from "../server/actions";
import { inferTemplate } from "../engine/template";
import { ObservationContent, TEMPLATES, type ConcernTemplate } from "../domain";
import type { RegionId } from "../anatomy-types";
import { REGIONS } from "../content/regions";
import type { Draft, Slot } from "./types";

const v = (s: Slot | undefined) => (s?.value && s.value !== "unsure" ? s.value : null);
const pick = <T extends string>(s: Slot | undefined, allowed: readonly T[]) => (s?.value && (allowed as readonly string[]).includes(s.value) ? (s.value as T) : null);
const transcript = (d: Draft) => d.statements.join("\n").slice(0, 2000) || null;

function observationFrom(d: Draft) {
  const o = d.obs;
  const notes = [
    v(o.appearance) && `Appearance: ${v(o.appearance)}`,
    v(o.associated) && v(o.associated) !== "no" && `Other changes: ${v(o.associated)}`,
    v(o.repeat) && `Happened more than once: ${v(o.repeat)}`,
    v(o.clarify) && `Where seen: ${v(o.clarify)}`,
    ...d.conflicts.map((c) => `You said “${c.earlier}” and later “${c.later}” (${c.field}) — both kept`),
  ].filter(Boolean).join("\n");
  return ObservationContent.parse({
    what: v(o.what) ?? "Something I noticed",
    region: d.region,
    side: pick(d.side ? { value: d.side, quote: null, via: null } : undefined, ["left", "right", "both", "middle", "unsure"] as const),
    noticedWhen: o.noticedWhen.value,
    activity: v(o.activity),
    changing: pick(o.changing, ["growing", "shrinking", "same", "comes-and-goes", "unsure"] as const),
    pain: pick(o.pain, ["none", "mild", "moderate", "severe", "unsure"] as const),
    dailyImpact: pick(o.impact, ["none", "some", "a-lot", "unsure"] as const),
    soughtCare: pick(o.care, ["no", "yes", "planning", "unsure"] as const),
    notes: notes || null,
  });
}

export function defaultTitle(d: Draft) {
  const what = v(d.obs.what);
  const where = d.region ? REGIONS[d.region as RegionId]?.shortName : null;
  if (what && what.length <= 60) return what;
  if (where) return `${where} — something I noticed`;
  return "Something I noticed";
}

export function createStory(s: Session, d: Draft, title: string | null, reminderInDays: number | null) {
  const now = nowFor(s.user.id).toISOString();
  const content = observationFrom(d);
  const tmpl = (d.template && (TEMPLATES as readonly string[]).includes(d.template) ? d.template : inferTemplate([content.what, ...d.statements].join(" "), d.region)) as ConcernTemplate;
  const t = (title?.trim() || defaultTitle(d)).slice(0, 80);
  return tx(() => {
    const c = createConcern(s.profile.id, { title: t, region: (d.region as RegionId) ?? null, template: tmpl, at: now });
    const o = addEvidence(s.profile.id, c.id, { kind: "observation", sourceType: "patient_observation", content: { ...content, captureMethod: "conversation" }, originalText: transcript(d), occurredAt: now, recordedAt: now, author: s.profile.name });
    const assumption = v(d.obs.assumption);
    if (assumption && assumption !== "no") {
      const a = addEvidence(s.profile.id, c.id, { kind: "assumption", sourceType: "patient_observation", content: { text: assumption }, recordedAt: now, occurredAt: now, author: s.profile.name, uncertainty: "Your interpretation — not confirmed" });
      relate(c.id, a.id, o.id, "interprets");
    }
    if (reminderInDays) addSchedule(s.profile.id, c.id, { dueAt: new Date(Date.parse(now) + reminderInDays * 864e5).toISOString(), basis: "user_selected", label: `Check in: ${t}`, createdAt: now });
    return { concernId: c.id, observationId: o.id };
  });
}

export function addObservation(s: Session, concernId: string, d: Draft) {
  getConcern(s.profile.id, concernId); // ownership check
  const now = nowFor(s.user.id).toISOString();
  const content = observationFrom(d);
  const o = addEvidence(s.profile.id, concernId, { kind: "observation", sourceType: "patient_observation", content: { ...content, captureMethod: "conversation" }, originalText: transcript(d), occurredAt: now, recordedAt: now, author: s.profile.name });
  return { observationId: o.id };
}

/** Days from a clinician's follow-up wording, e.g. "in 2 weeks" → 14. Only used when the person chooses a reminder. */
export function daysFrom(text: string | null): number | null {
  if (!text) return null;
  const m = text.match(/(\d+|one|two|three|four|six)\s*(day|week|month)s?/i);
  if (!m) return null;
  const n = Number(m[1]) || { one: 1, two: 2, three: 3, four: 4, six: 6 }[m[1].toLowerCase() as "one"] || 1;
  const unit = m[2].toLowerCase();
  return Math.min(180, unit === "day" ? n : unit === "week" ? n * 7 : n * 30);
}

export function addEncounter(s: Session, concernId: string, d: Draft, opts: { followUpReminder: boolean; questions: string[] }) {
  const e = d.enc;
  const date = v(e.date);
  const fuDays = opts.followUpReminder ? daysFrom(v(e.followUp)) : null;
  return saveEncounter(s, concernId, {
    encounter: {
      date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
      dateConfirmed: false,
      providerType: v(e.providerRole),
      setting: v(e.facilityType),
      reason: v(e.reason),
      facilityName: v(e.facilityName),
      facilityAddress: null,
      providerName: v(e.providerName),
      followUpContact: v(e.followUpContact),
      notesAvailable: e.visitSummary.value === "yes" ? "yes" : e.visitSummary.value === "no" ? "no" : "unknown",
      captureMethod: "conversation",
      extractedBy: "manual",
    },
    sourceType: "patient_recollection",
    originalText: transcript(d),
    documentId: null,
    items: {
      assessment: v(e.assessment),
      management: (v(e.management) ?? "").split(/;\s*/).map((x) => x.trim()).filter(Boolean).slice(0, 10),
      recoveryExpectation: v(e.recoveryExpectation),
      followUp: v(e.followUp),
      reassessment: null,
    },
    questions: opts.questions,
    followUpReminder: fuDays ? { inDays: fuDays, label: "Follow-up from your visit" } : null,
  });
}

export function addCheckin(s: Session, concernId: string, d: Draft, nextInDays: number | null) {
  const c = d.chk;
  const status = pick(c.status, ["improving", "unchanged", "worsening", "uncertain"] as const) ?? "uncertain";
  const helped = pick(c.managementHelped, ["yes", "partly", "no", "unsure"] as const) ?? "unsure";
  return saveCheckin(s, {
    concernId,
    scheduleId: null,
    checkin: {
      status,
      managementHelped: helped,
      followedInstructions: "unsure",
      newObservations: v(c.newObservations) && v(c.newObservations) !== "no" ? v(c.newObservations) : null,
      note: transcript(d),
      remember: null,
      size: null,
    },
    nextInDays,
  });
}

export function addQuestions(s: Session, concernId: string, questions: string[]) {
  getConcern(s.profile.id, concernId);
  const now = nowFor(s.user.id).toISOString();
  return questions.map((text) => addEvidence(s.profile.id, concernId, { kind: "question", sourceType: "patient_observation", content: { text, status: "open", origin: "user", answer: null }, recordedAt: now, occurredAt: now, author: s.profile.name }).id);
}

export function scheduleReminder(s: Session, concernId: string, inDays: number, label: string, basis: "clinician_instruction" | "user_selected") {
  getConcern(s.profile.id, concernId);
  const now = nowFor(s.user.id).toISOString();
  return addSchedule(s.profile.id, concernId, { dueAt: new Date(Date.parse(now) + inDays * 864e5).toISOString(), basis, label, createdAt: now });
}
