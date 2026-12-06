// "My 60-Second Health Story": an evidence-grounded summary built ONLY from
// recorded evidence. Each line keeps a reference to its source evidence.
import type { ConcernBundle, EvidenceRecord, SourceType } from "../domain";
import { CHANGE_LABEL, formatSize } from "../domain";
import { analyze, fmtDate } from "./gaps";
import { REGIONS } from "../content/regions";

export interface Line { text: string; source: SourceType | "missing"; ref?: string; date?: string | null }

export interface HealthStory {
  generatedAt: string;
  synthetic: boolean;
  patient: { name: string | null; birthYear: string | null; contact: string | null };
  concern: { title: string; region: string | null; firstNoticed: string | null };
  original: Line[];
  encounters: { heading: string; notesAvailable: "yes" | "no" | "unknown"; lines: Line[]; ref: string }[];
  response: Line[];
  changes: Line[];
  documents: { filename: string; uploadedAt: string }[];
  missing: Line[];
  questions: string[];
  /** sections the patient chose to leave out (shown as omitted, never as "nothing recorded") */
  excluded?: string[];
}

export const SUMMARY_SECTIONS = ["original", "encounters", "response", "changes", "documents", "missing", "questions"] as const;
export type SummarySection = (typeof SUMMARY_SECTIONS)[number];
export const SECTION_LABEL: Record<SummarySection, string> = { original: "What I originally noticed", encounters: "Previous visits", response: "How it has responded", changes: "What has changed", documents: "Attached records", missing: "Information not available", questions: "My questions" };
/** Parses a comma-separated exclude list from a URL or request. Unknown names are ignored. */
export function parseExclude(v: string | null | undefined): SummarySection[] {
  return (v ?? "").split(",").filter((x): x is SummarySection => (SUMMARY_SECTIONS as readonly string[]).includes(x));
}

export interface StoryOptions { name?: string | null; birthYear?: string | null; contact?: string | null; includeQuestions?: boolean; exclude?: SummarySection[] }

const s = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const tag = (e: EvidenceRecord): SourceType => e.sourceType;

export function buildHealthStory(b: ConcernBundle, opts: StoryOptions = {}, now = new Date()): HealthStory {
  const a = analyze(b, now);
  const obs = b.evidence.filter((e) => e.kind === "observation");
  const first = obs[0];
  const original: Line[] = [];
  if (first) {
    const c = first.content;
    original.push({ text: `Noticed: ${s(c.what) ?? "Not recorded"}${c.side && c.side !== "unsure" ? ` (${c.side} side)` : ""}`, source: tag(first), ref: first.id, date: first.occurredAt });
    if (s(c.noticedWhen)) original.push({ text: `When: ${c.noticedWhen}`, source: tag(first), ref: first.id });
    if (s(c.activity)) original.push({ text: `Context: noticed while ${c.activity}`, source: tag(first), ref: first.id });
    if (c.pain) original.push({ text: `Pain at the time: ${c.pain === "none" ? "none reported" : c.pain}`, source: tag(first), ref: first.id });
    if (c.changing) original.push({ text: `Changing at the time: ${c.changing === "growing" ? "getting bigger" : c.changing === "same" ? "not changing" : c.changing}`, source: tag(first), ref: first.id });
    const size = formatSize(c.size as never);
    if (size) original.push({ text: `Size: ${size}`, source: tag(first), ref: first.id });
  }
  for (const as of b.evidence.filter((e) => e.kind === "assumption")) {
    original.push({ text: `My own interpretation at the time (not a diagnosis): ${as.content.text}`, source: tag(as), ref: as.id });
  }

  const encounters = b.evidence
    .filter((e) => e.kind === "encounter")
    .sort((x, y) => (s(x.content.date) ?? x.recordedAt).localeCompare(s(y.content.date) ?? y.recordedAt))
    .map((enc) => {
      const kids = (kind: EvidenceRecord["kind"]) => {
        const ids = new Set(b.relations.filter((r) => r.toId === enc.id).map((r) => r.fromId));
        return b.evidence.filter((e) => e.kind === kind && ids.has(e.id));
      };
      const lines: Line[] = [];
      const add = (label: string, kind: EvidenceRecord["kind"]) => {
        const items = kids(kind);
        if (!items.length) lines.push({ text: `${label}: Not available`, source: "missing" });
        for (const i of items) lines.push({ text: `${label}: ${i.content.text}`, source: tag(i), ref: i.id });
      };
      if (s(enc.content.reason)) lines.push({ text: `Reason: ${enc.content.reason}`, source: tag(enc), ref: enc.id });
      if (s(enc.content.followUpContact)) lines.push({ text: `Follow-up contact: ${enc.content.followUpContact}`, source: tag(enc), ref: enc.id });
      add("Assessment", "assessment");
      add("Recommended", "management");
      add("Expected recovery", "recovery_expectation");
      add("Follow-up", "follow_up");
      add("Come back sooner if", "reassessment");
      const date = s(enc.content.date);
      return {
        heading: `${[s(enc.content.providerType) ?? "Healthcare visit", s(enc.content.providerName)].filter(Boolean).join(" ")}${s(enc.content.facilityName) ? `, ${enc.content.facilityName}` : s(enc.content.setting) ? `, ${enc.content.setting}` : ""} — ${date ? fmtDate(date + "T12:00:00") : "date not recorded"}`,
        notesAvailable: (enc.content.notesAvailable as "yes" | "no" | "unknown") ?? "unknown",
        lines,
        ref: enc.id,
      };
    });

  const response: Line[] = b.evidence
    .filter((e) => e.kind === "checkin")
    .map((c) => {
      const parts = [CHANGE_LABEL[c.content.status as keyof typeof CHANGE_LABEL] ?? "Update"];
      if (c.content.followedInstructions && c.content.followedInstructions !== "unsure" && c.content.followedInstructions !== "not-applicable") parts.push(`followed recommendations: ${c.content.followedInstructions}`);
      if (c.content.managementHelped && c.content.managementHelped !== "unsure" && c.content.managementHelped !== "not-applicable") parts.push(`management helped: ${c.content.managementHelped}`);
      const size = formatSize(c.content.size as never);
      if (size) parts.push(`size ${size}`);
      const words = s(c.content.note) ?? c.originalText;
      return { text: `${parts.join("; ")}${words ? ` — in my words: "${words}"` : ""}`, source: tag(c), ref: c.id, date: c.occurredAt ?? c.recordedAt };
    });

  const changes: Line[] = a.changed.map((t) => ({ text: t, source: "patient_observation" }));
  for (const n of b.evidence.filter((e) => e.kind === "observation").slice(1)) {
    changes.push({ text: `Later observation: ${n.content.what}`, source: tag(n), ref: n.id, date: n.occurredAt ?? n.recordedAt });
  }
  for (const c of a.recovery.conflicts) changes.push({ text: `Mixed picture: ${c.structured}, but also wrote "${c.freeText}"`, source: "patient_observation", ref: c.evidenceId });

  const missing: Line[] = a.information.filter((g) => g.field !== "conflict").map((g) => ({ text: g.detail, source: "missing" as const }));
  if (!a.recovery.expectation) missing.push({ text: "Expected recovery: not documented, so progress can't be compared with an expectation.", source: "missing" });

  const ex = new Set(opts.exclude ?? []);
  if (opts.includeQuestions === false) ex.add("questions");
  return {
    generatedAt: now.toISOString(),
    synthetic: b.concern.synthetic,
    patient: { name: opts.name ?? null, birthYear: opts.birthYear ?? null, contact: opts.contact ?? null },
    concern: { title: b.concern.title, region: b.concern.region ? REGIONS[b.concern.region]?.name ?? b.concern.region : null, firstNoticed: s(first?.content.noticedWhen) ?? (first?.occurredAt ? fmtDate(first.occurredAt) : null) },
    original: ex.has("original") ? [] : original,
    encounters: ex.has("encounters") ? [] : encounters,
    response: ex.has("response") ? [] : response,
    changes: ex.has("changes") ? [] : dedupe(changes),
    documents: ex.has("documents") ? [] : b.documents.map((d) => ({ filename: d.filename, uploadedAt: d.uploadedAt })),
    missing: ex.has("missing") ? [] : dedupe(missing),
    // Questions the person chose (saved in the story) take precedence over generated suggestions.
    excluded: [...ex],
    questions: ex.has("questions") ? [] : savedQuestions(b).length ? savedQuestions(b) : a.questions,
  };
}

function savedQuestions(b: ConcernBundle) {
  return b.evidence.filter((e) => e.kind === "question" && e.content.status !== "answered").map((e) => String(e.content.text)).slice(0, 10);
}

function dedupe(lines: Line[]) {
  const seen = new Set<string>();
  return lines.filter((l) => (seen.has(l.text) ? false : (seen.add(l.text), true)));
}

export const SOURCE_SHORT: Record<Line["source"], string> = {
  patient_observation: "Patient observed",
  patient_recollection: "Patient recollection",
  clinical_document: "Supplied document",
  generated_summary: "Summary",
  system: "BodyStory",
  missing: "Not available",
};

export function storyToText(h: HealthStory): string {
  const out: string[] = [];
  out.push(`MY 60-SECOND HEALTH STORY — ${h.concern.title}`);
  if (h.synthetic) out.push("SYNTHETIC DEMONSTRATION DATA — not a real patient");
  const id = [h.patient.name, h.patient.birthYear && `born ${h.patient.birthYear}`, h.patient.contact].filter(Boolean).join(" · ");
  if (id) out.push(id);
  out.push(`Prepared by the patient with BodyStory on ${fmtDate(h.generatedAt)}. Patient-reported information is marked; it has not been verified by a clinician.`);
  const sec = (title: string, lines: Line[]) => {
    if (!lines.length) return;
    out.push("", title.toUpperCase());
    for (const l of lines) out.push(`• ${l.text} [${SOURCE_SHORT[l.source]}]`);
  };
  sec("What I originally noticed", h.original);
  if (h.encounters.length) {
    out.push("", "PREVIOUS HEALTHCARE VISITS");
    for (const e of h.encounters) {
      out.push(`${e.heading}${e.notesAvailable === "no" ? " (visit notes not available to me)" : ""}`);
      for (const l of e.lines) out.push(`  • ${l.text} [${SOURCE_SHORT[l.source]}]`);
    }
  }
  sec("How it has responded", h.response);
  sec("What has changed", h.changes);
  if (h.documents.length) { out.push("", "ATTACHED RECORDS"); for (const d of h.documents) out.push(`• ${d.filename}`); }
  sec("Information not available", h.missing);
  if (h.questions.length) { out.push("", "MY QUESTIONS"); h.questions.forEach((q, i) => out.push(`${i + 1}. ${q}`)); }
  return out.join("\n");
}
