// The Three-Gap Engine: deterministic analysis of a concern's evidence.
// It never diagnoses, never scores clinical quality and never invents values —
// anything not recorded is reported as "Not available".
import type { ChangeStatus, ConcernBundle, ConcernTemplate, EvidenceRecord, Size } from "../domain";
import { CHANGE_LABEL } from "../domain";
import type { SafetyGuidance } from "../content/education";
import { assessSafety } from "./protocols";
import { changeSignals, HEDGE, mentionsNewObservation, parseDurationDays } from "./text";

export interface UnderstandingItem {
  observation: string;
  interpretation: string;
  interpretationId: string;
  established: { text: string; source: "document" | "recollection" | "none"; evidenceId?: string }[];
  explanation: string;
  educationIds: string[];
  questions: string[];
}

export interface InfoGap {
  id: string;
  field: string;
  label: string;
  detail: string;
  importance: "important" | "useful";
  encounterId?: string;
  question: string;
}

export interface RecoveryPoint {
  at: string;
  status: ChangeStatus | null;
  label: string;
  source: "observation" | "checkin";
  evidenceId: string;
  size: Size | null;
  text: string | null;
}

export interface Conflict {
  evidenceId: string;
  structured: string;
  freeText: string;
  explanation: string;
}

export interface RecoveryAnalysis {
  points: RecoveryPoint[];
  latest: ChangeStatus | null;
  expectation: { text: string; evidenceId: string; days: number | null; dueBy: string | null } | null;
  comparison: string;
  adherenceNote: string | null;
  conflicts: Conflict[];
  newObservations: { evidenceId: string; text: string; at: string }[];
  sizes: { at: string; size: Size }[];
}

export interface GapAnalysis {
  understanding: UnderstandingItem[];
  understandingEducation: string[];
  information: InfoGap[];
  availability: { available: number; expected: number; label: string };
  recovery: RecoveryAnalysis;
  safety: SafetyGuidance[];
  known: { text: string; evidenceId: string; source: string }[];
  uncertain: string[];
  changed: string[];
  communicate: string[];
  questions: string[];
  headline: string;
}

const byKind = (b: ConcernBundle, k: EvidenceRecord["kind"]) => b.evidence.filter((e) => e.kind === k);
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const when = (e: EvidenceRecord) => e.occurredAt ?? e.recordedAt;
const childrenOf = (b: ConcernBundle, encounterId: string, kind: EvidenceRecord["kind"]) => {
  const ids = new Set(b.relations.filter((r) => r.toId === encounterId).map((r) => r.fromId));
  return b.evidence.filter((e) => e.kind === kind && ids.has(e.id));
};

function observationSummary(o: EvidenceRecord | undefined): string {
  if (!o) return "No observation recorded";
  const c = o.content;
  const parts = [str(c.what)];
  if (c.pain === "none") parts.push("no pain reported");
  if (str(c.activity)) parts.push(`noticed while ${str(c.activity)}`);
  return parts.filter(Boolean).join(", ");
}

/** Concern-specific templates: which missing items matter, and how much. */
const TEMPLATE_FIELDS: Record<ConcernTemplate, { field: string; importance: InfoGap["importance"] }[]> = {
  "lump-swelling": [
    { field: "assessment", importance: "important" },
    { field: "management", importance: "important" },
    { field: "recovery_expectation", importance: "important" },
    { field: "follow_up", importance: "important" },
    { field: "reassessment", importance: "important" },
    { field: "notes", importance: "important" },
  ],
  injury: [
    { field: "management", importance: "important" },
    { field: "recovery_expectation", importance: "important" },
    { field: "reassessment", importance: "important" },
    { field: "follow_up", importance: "useful" },
    { field: "assessment", importance: "useful" },
    { field: "notes", importance: "useful" },
  ],
  joint: [
    { field: "assessment", importance: "useful" },
    { field: "management", importance: "important" },
    { field: "recovery_expectation", importance: "important" },
    { field: "reassessment", importance: "important" },
    { field: "follow_up", importance: "useful" },
  ],
  fatigue: [
    { field: "assessment", importance: "useful" },
    { field: "management", importance: "useful" },
    { field: "follow_up", importance: "important" },
    { field: "reassessment", importance: "important" },
  ],
  skin: [
    { field: "assessment", importance: "useful" },
    { field: "follow_up", importance: "important" },
    { field: "reassessment", importance: "important" },
    { field: "notes", importance: "useful" },
  ],
  urinary: [
    { field: "assessment", importance: "important" },
    { field: "follow_up", importance: "important" },
    { field: "reassessment", importance: "important" },
    { field: "notes", importance: "useful" },
  ],
  headache: [
    { field: "assessment", importance: "useful" },
    { field: "management", importance: "important" },
    { field: "reassessment", importance: "important" },
    { field: "follow_up", importance: "useful" },
  ],
  digestive: [
    { field: "assessment", importance: "useful" },
    { field: "management", importance: "important" },
    { field: "follow_up", importance: "important" },
    { field: "reassessment", importance: "important" },
  ],
  general: [
    { field: "management", importance: "useful" },
    { field: "follow_up", importance: "important" },
    { field: "reassessment", importance: "useful" },
  ],
};

const FIELD_COPY: Record<string, { label: string; detail: string; question: string }> = {
  assessment: {
    label: "What the clinician thought",
    detail: "No assessment from this visit is recorded.",
    question: "What do you think is causing this, and how sure can we be at this stage?",
  },
  management: {
    label: "Recommended management",
    detail: "What you were advised to do isn't recorded.",
    question: "What should I be doing for this, and for how long?",
  },
  recovery_expectation: {
    label: "Expected recovery",
    detail: "There's no record of what improvement to expect, or by when.",
    question: "What improvement should I expect, and when should I contact you again?",
  },
  follow_up: {
    label: "Follow-up timing",
    detail: "No follow-up plan is recorded.",
    question: "When should I come back or check in with you about this?",
  },
  reassessment: {
    label: "When to seek reassessment",
    detail: "There's no record of which changes should prompt you to come back sooner.",
    question: "What changes would mean I should come back sooner?",
  },
  notes: {
    label: "Visit notes or summary",
    detail: "You don't have the clinician's own notes or a visit summary from this visit.",
    question: "Could I have a copy of the visit summary or notes from this appointment?",
  },
};

function encounterLabel(e: EvidenceRecord) {
  const p = str(e.content.providerType) ?? "Healthcare visit";
  const d = str(e.content.date);
  return d ? `${p} (${new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })})` : `${p} (date not recorded)`;
}

export function analyze(bundle: ConcernBundle, now: Date = new Date()): GapAnalysis {
  const { concern } = bundle;
  const observations = byKind(bundle, "observation");
  const firstObs = observations[0];
  const assumptions = byKind(bundle, "assumption");
  const encounters = byKind(bundle, "encounter").sort((a, b) => (str(a.content.date) ?? when(a)).localeCompare(str(b.content.date) ?? when(b)));
  const assessments = byKind(bundle, "assessment");
  const checkins = byKind(bundle, "checkin").sort((a, b) => when(a).localeCompare(when(b)));
  const isLump = concern.template === "lump-swelling";

  // ---------------- Gap 1: Understanding ----------------
  const understanding: UnderstandingItem[] = assumptions.map((a) => {
    const docAssess = assessments.filter((x) => x.sourceType === "clinical_document");
    const recAssess = assessments.filter((x) => x.sourceType === "patient_recollection");
    const established: UnderstandingItem["established"] = [
      ...docAssess.map((x) => ({ text: String(x.content.text), source: "document" as const, evidenceId: x.id })),
      ...recAssess.map((x) => ({ text: String(x.content.text), source: "recollection" as const, evidenceId: x.id })),
    ];
    if (!established.length) established.push({ text: "No documented confirmation", source: "none" });
    const hedged = recAssess.some((x) => HEDGE.test(String(x.content.text)));
    let explanation: string;
    if (docAssess.length) {
      explanation = "A document you added records an assessment. Compare it with your own interpretation — if they differ, it's worth asking about.";
    } else if (recAssess.length) {
      explanation = hedged
        ? "As you remember it, a clinician described this as a possibility. That's different from a confirmed explanation, and nothing in your records documents it."
        : "You remember a clinician's view, but no document you've added records it. Your interpretation may be right — it just hasn't been confirmed in available records.";
    } else {
      explanation = "Your interpretation may be right, but nothing in your available records confirms it yet. It's an explanation to check, not an established fact.";
    }
    const edu = ["symptom-not-diagnosis"];
    const o = firstObs?.content;
    if (o && str(o.activity)) edu.unshift("timing-not-cause");
    if (o && o.pain === "none" && isLump) edu.push("painless-can-matter");
    return {
      observation: observationSummary(firstObs),
      interpretation: String(a.content.text),
      interpretationId: a.id,
      established,
      explanation,
      educationIds: edu,
      questions: [
        `I've been thinking it might be "${String(a.content.text)}". What would help confirm or rule that out?`,
        "Is there anything about this that you'd want to look into further?",
      ],
    };
  });

  // ---------------- Gap 3 (computed first; feeds others): Recovery ----------------
  const points: RecoveryPoint[] = [];
  for (const o of observations) {
    const ch = o.content.changing as string | null;
    const status: ChangeStatus | null = ch === "growing" ? "worsening" : ch === "shrinking" ? "improving" : ch === "same" ? "unchanged" : ch === "unsure" ? "uncertain" : null;
    points.push({ at: when(o), status, label: o === firstObs ? "First noticed" : "Observation", source: "observation", evidenceId: o.id, size: (o.content.size as Size) ?? null, text: str(o.content.what) });
  }
  const conflicts: Conflict[] = [];
  const newObservations: RecoveryAnalysis["newObservations"] = [];
  for (const c of checkins) {
    const status = c.content.status as ChangeStatus;
    points.push({ at: when(c), status, label: "Check-in", source: "checkin", evidenceId: c.id, size: (c.content.size as Size) ?? null, text: str(c.content.note) ?? str(c.content.newObservations) });
    const free = [str(c.content.note), str(c.content.newObservations), c.originalText].filter(Boolean).join(". ");
    const signals = changeSignals(free);
    const contradictory =
      (status === "improving" && signals.includes("worsening")) ||
      (status === "worsening" && signals.includes("improving") && !signals.includes("worsening")) ||
      (status === "unchanged" && signals.includes("worsening")) ||
      // "Getting better" alongside a newly described change is a mixed picture worth clarifying.
      (status === "improving" && mentionsNewObservation(free));
    if (contradictory || (c.content.interpreted as { conflict?: boolean } | null)?.conflict) {
      conflicts.push({
        evidenceId: c.id,
        structured: `You selected "${CHANGE_LABEL[status]}"`,
        freeText: free,
        explanation: "Your selected answer and your own words seem to describe different things. Both are kept exactly as you gave them — it may help to clarify which part is improving and which isn't.",
      });
    }
    const newText = str(c.content.newObservations);
    if (newText || mentionsNewObservation(str(c.content.note))) {
      newObservations.push({ evidenceId: c.id, text: newText ?? String(c.content.note), at: when(c) });
    }
  }
  points.sort((a, b) => a.at.localeCompare(b.at));
  const latestPoint = [...points].reverse().find((p) => p.status && p.status !== "uncertain") ?? [...points].reverse().find((p) => p.status);
  // A worsening signal in free text overrides an "uncertain" structured answer for safety purposes.
  const latestCheckin = checkins[checkins.length - 1];
  const latestText = latestCheckin ? [str(latestCheckin.content.note), latestCheckin.originalText].filter(Boolean).join(". ") : "";
  const latestSignals = changeSignals(latestText);
  const latest: ChangeStatus | null = latestPoint?.status ?? null;

  const expEv = byKind(bundle, "recovery_expectation").sort((a, b) => when(b).localeCompare(when(a)))[0];
  let expectation: RecoveryAnalysis["expectation"] = null;
  if (expEv) {
    const days = parseDurationDays(String(expEv.content.text));
    const enc = encounters.find((e) => bundle.relations.some((r) => r.fromId === expEv.id && r.toId === e.id));
    const start = enc ? str(enc.content.date) ?? when(enc) : when(expEv);
    const dueBy = days != null ? new Date(new Date(start).getTime() + days * 864e5).toISOString() : null;
    expectation = { text: String(expEv.content.text), evidenceId: expEv.id, days, dueBy };
  }
  let comparison: string;
  if (!expectation) {
    comparison = "Expected recovery wasn't documented, so a formal comparison with an expectation can't be made. Your reported changes can still be shared with a clinician.";
  } else if (expectation.dueBy == null) {
    comparison = `Expected recovery is recorded ("${expectation.text}") but without a timeframe, so progress can only be compared qualitatively.`;
  } else if (now.getTime() < new Date(expectation.dueBy).getTime()) {
    comparison = `The recorded expectation ("${expectation.text}") runs until about ${fmtDate(expectation.dueBy)}. You're still within that window${latest ? ` — latest update: ${CHANGE_LABEL[latest].toLowerCase()}` : ""}.`;
  } else if (latest === "improving") {
    comparison = `The recorded expectation ("${expectation.text}") has passed, and your latest update says it's improving — consistent with what was expected.`;
  } else {
    comparison = `The recorded expectation ("${expectation.text}") passed around ${fmtDate(expectation.dueBy)}, and your latest update says "${latest ? CHANGE_LABEL[latest].toLowerCase() : "no update"}". That's a reason to check back with a clinician.`;
  }
  const followedAndWorse = checkins.filter((c) => c.content.status === "worsening" && (c.content.followedInstructions === "yes" || c.content.followedInstructions === "partly"));
  const managementTexts = byKind(bundle, "management").map((m) => lowerFirst(String(m.content.text)));
  const adherenceNote = followedAndWorse.length
    ? `You reported it getting worse while following the recommended management${managementTexts.length ? ` (${managementTexts.join("; ")})` : ""}.`
    : null;
  const sizes = points.filter((p) => p.size).map((p) => ({ at: p.at, size: p.size! }));
  const recovery: RecoveryAnalysis = { points, latest, expectation, comparison, adherenceNote, conflicts, newObservations, sizes };

  // ---------------- Gap 2: Information ----------------
  const information: InfoGap[] = [];
  const fields = TEMPLATE_FIELDS[concern.template] ?? TEMPLATE_FIELDS.general;
  let expected = 0;
  let available = 0;
  encounters.forEach((enc, i) => {
    const label = encounterLabel(enc);
    for (const f of fields) {
      expected++;
      let present: boolean;
      if (f.field === "notes") present = enc.content.notesAvailable === "yes" || bundle.evidence.some((e) => e.kind === "document" && bundle.relations.some((r) => r.fromId === e.id && r.toId === enc.id));
      else present = childrenOf(bundle, enc.id, f.field as EvidenceRecord["kind"]).length > 0;
      if (present) { available++; continue; }
      const copy = FIELD_COPY[f.field];
      information.push({
        id: `${enc.id}:${f.field}`,
        field: f.field,
        label: copy.label,
        detail: `${label}: ${copy.detail}`,
        importance: f.importance,
        encounterId: enc.id,
        question: copy.question,
      });
    }
    if (!str(enc.content.date)) {
      information.push({ id: `${enc.id}:date`, field: "date", label: "Visit date", detail: `${label}: the date of this visit isn't recorded.`, importance: "useful", encounterId: enc.id, question: "Could you confirm the date of my earlier visit?" });
    }
    if (enc.content.notesAvailable === "no" && i < encounters.length - 1) {
      information.push({
        id: `${enc.id}:unavailable`, field: "records", label: "Earlier records unavailable",
        detail: `${label}: notes from this earlier visit aren't available, so later clinicians may not be able to see what was assessed or recommended.`,
        importance: "important", encounterId: enc.id,
        question: "My earlier visit notes may not be in your system — can I tell you what was recommended, and can we request them?",
      });
    }
  });
  // Assessments known only from memory
  const onlyRecollection = assessments.length > 0 && assessments.every((a) => a.sourceType === "patient_recollection");
  if (onlyRecollection) {
    information.push({
      id: "assessment-source", field: "source", label: "Assessment known only from memory",
      detail: "Every assessment in this story is from your recollection; none is backed by a document you've added.",
      importance: "useful", question: "Could you write down what you think this is, so I have it for future appointments?",
    });
  }
  // Differing descriptions across encounters
  const assessTexts = new Map<string, string>();
  for (const enc of encounters) {
    const a = childrenOf(bundle, enc.id, "assessment")[0];
    if (a) assessTexts.set(enc.id, String(a.content.text).toLowerCase());
  }
  if (new Set(assessTexts.values()).size > 1) {
    information.push({
      id: "assessment-differs", field: "conflict", label: "Different descriptions across visits",
      detail: "Different visits describe this concern differently. That's common as information develops — it's worth making sure everyone has the full picture.",
      importance: "important", question: "Earlier visits described this differently — how do those views fit together?",
    });
  }
  if (!encounters.length) {
    information.push({
      id: "no-visits", field: "visits", label: "No healthcare visits recorded",
      detail: "You haven't recorded a healthcare visit for this concern yet.",
      importance: isLump ? "important" : "useful", question: "Should this be examined, and by whom?",
    });
  }
  for (const c of conflicts) {
    information.push({ id: `conflict:${c.evidenceId}`, field: "conflict", label: "Your answers differ", detail: `${c.structured}, but you wrote: "${truncate(c.freeText, 120)}".`, importance: "important", question: "Which parts are getting better, and which aren't?" });
  }

  // ---------------- Safety guidance ----------------
  const allText = bundle.evidence.map((e) => [e.originalText, str(e.content.note), str(e.content.newObservations), str(e.content.what)].filter(Boolean).join(" ")).join(" \n ");
  const growing = latest === "worsening" || latestSignals.includes("worsening") || (firstObs?.content.changing === "growing" && latest !== "improving");
  const safety: SafetyGuidance[] = assessSafety({
    template: concern.template,
    text: allText,
    growing,
    worsening: latest === "worsening" || latestSignals.includes("worsening"),
    improving: latest === "improving",
    daysSinceFirst: firstObs ? (now.getTime() - new Date(when(firstObs)).getTime()) / 864e5 : null,
    hasEncounter: encounters.length > 0,
    noticedWhen: str(firstObs?.content.noticedWhen),
  });

  // ---------------- Explorer summaries ----------------
  const known: GapAnalysis["known"] = [];
  if (firstObs) known.push({ text: `First noticed: ${observationSummary(firstObs)}`, evidenceId: firstObs.id, source: firstObs.sourceType });
  for (const enc of encounters) known.push({ text: `Visited ${encounterLabel(enc)}`, evidenceId: enc.id, source: enc.sourceType });
  for (const m of byKind(bundle, "management")) known.push({ text: `Recommended: ${m.content.text}${m.sourceType === "patient_recollection" ? " (as you remember it)" : ""}`, evidenceId: m.id, source: m.sourceType });
  for (const a of byKind(bundle, "assessment").filter((x) => x.sourceType === "clinical_document")) known.push({ text: `Documented assessment: ${a.content.text}`, evidenceId: a.id, source: a.sourceType });

  const uncertain: string[] = [];
  for (const u of understanding) if (u.established[0].source !== "document") uncertain.push(`Whether "${u.interpretation}" is the explanation — not confirmed in available records`);
  for (const g of information.filter((x) => x.importance === "important").slice(0, 4)) uncertain.push(g.detail);

  const changed: string[] = [];
  const firstStatus = points.find((p) => p.status)?.status;
  if (latest && points.length > 1) changed.push(`Latest update: ${CHANGE_LABEL[latest].toLowerCase()}${firstStatus && firstStatus !== latest ? ` (earlier: ${CHANGE_LABEL[firstStatus].toLowerCase()})` : ""}`);
  if (adherenceNote) changed.push(adherenceNote);
  for (const n of newObservations) changed.push(`New observation: ${n.text}`);
  if (sizes.length >= 2) changed.push(`Size reported: ${sizes.map((s) => `${s.size.value} ${s.size.unit}`).join(" → ")} (${sizes.every((s) => s.size.measuredBy === "self") ? "self-measured" : "mixed sources"})`);

  const communicate: string[] = [];
  if (firstObs) communicate.push(`What I first noticed: ${observationSummary(firstObs)}${str(firstObs.content.noticedWhen) ? ` (${firstObs.content.noticedWhen})` : ""}.`);
  if (adherenceNote) communicate.push(adherenceNote.replace(/^You reported/, "I've noticed"));
  else if (latest === "worsening") communicate.push("It has been getting worse.");
  if (encounters.some((e) => e.content.notesAvailable === "no")) communicate.push("Notes from my earlier visit(s) may not be available to you — here's what I remember.");
  for (const c of conflicts) communicate.push(`Some parts may be improving while others aren't: "${truncate(c.freeText, 100)}"`);

  const questions = unique([
    ...information.filter((g) => g.importance === "important").map((g) => g.question),
    ...understanding.flatMap((u) => u.questions.slice(0, 1)),
    ...(growing && isLump ? ["It's still growing — should we investigate this further, and should I see a doctor?"] : []),
    ...byKind(bundle, "question").filter((q) => q.content.status !== "answered").map((q) => String(q.content.text)),
  ]).slice(0, 8);

  const understandingEducation = unique([
    ...understanding.flatMap((u) => u.educationIds),
    ...(growing ? ["new-change-reassess"] : []),
    ...(growing && isLump ? ["growing-lump-evaluation"] : []),
    ...(conflicts.length || (latest === "improving" && newObservations.length) ? ["partial-improvement"] : []),
    ...(information.some((g) => g.field === "recovery_expectation") ? ["know-what-to-expect"] : []),
    ...(encounters.length > 1 || encounters.some((e) => e.content.notesAvailable === "no") ? ["bring-your-story"] : []),
    ...(concern.template === "fatigue" ? ["fatigue-pattern"] : []),
    ...(concern.template === "skin" ? ["skin-change"] : []),
    ...(latest === "improving" && !conflicts.length && !growing ? ["ordinary-recovery"] : []),
  ]);

  const headline = growing && isLump
    ? "This has been getting bigger. That's important to share with a doctor soon."
    : conflicts.length
      ? "Some of your answers point in different directions — worth clarifying."
      : latest === "improving"
        ? "Your updates show steady improvement."
        : information.length
          ? "Some useful information isn't available yet."
          : "Your story is up to date.";

  return {
    understanding,
    understandingEducation,
    information,
    availability: { available, expected, label: "Information availability — not a measure of the quality of care" },
    recovery,
    safety,
    known,
    uncertain,
    changed,
    communicate,
    questions,
    headline,
  };
}

function unique<T>(a: T[]) { return [...new Set(a)]; }
function lowerFirst(s: string) { return s ? s[0].toLowerCase() + s.slice(1) : s; }
function truncate(s: string, n: number) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }
export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
