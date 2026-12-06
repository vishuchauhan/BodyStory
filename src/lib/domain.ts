// Domain model shared by client and server. Every health statement carries
// its source, verification status and timestamps (the "evidence ledger").
import { z } from "zod";
import type { RegionId } from "./anatomy-types";

export const SOURCE_TYPES = [
  "patient_observation", // what the person directly noticed
  "patient_recollection", // what the person remembers a clinician saying
  "clinical_document", // text present in a document the person supplied
  "generated_summary", // produced by BodyStory from the items above
  "system", // structural records (e.g. reminders)
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const SOURCE_LABEL: Record<SourceType, string> = {
  patient_observation: "Your observation",
  patient_recollection: "Your recollection",
  clinical_document: "From a document you added",
  generated_summary: "BodyStory summary",
  system: "BodyStory",
};

export const VERIFICATION = ["patient_reported", "document_supported", "needs_review"] as const;
export type Verification = (typeof VERIFICATION)[number];
export const VERIFICATION_LABEL: Record<Verification, string> = {
  patient_reported: "Patient-reported",
  document_supported: "Appears in supplied document",
  needs_review: "Needs your review",
};

export const EVIDENCE_KINDS = [
  "observation",
  "assumption",
  "context",
  "encounter",
  "assessment",
  "management",
  "recovery_expectation",
  "follow_up",
  "reassessment",
  "checkin",
  "document",
  "question",
  "note",
] as const;
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

export const KIND_LABEL: Record<EvidenceKind, string> = {
  observation: "Observation",
  assumption: "Your interpretation",
  context: "Context",
  encounter: "Healthcare visit",
  assessment: "Assessment",
  management: "Recommended management",
  recovery_expectation: "Expected recovery",
  follow_up: "Follow-up",
  reassessment: "When to seek reassessment",
  checkin: "Check-in",
  document: "Document",
  question: "Question",
  note: "Note",
};

export const RELATION_TYPES = [
  "discusses", // encounter -> observation
  "assessed_during", // assessment -> encounter
  "recommended_during", // management -> encounter
  "expected_after", // recovery_expectation -> encounter
  "follow_up_from", // follow_up / reassessment -> encounter
  "follows", // checkin -> management
  "differs_from", // later observation/checkin -> earlier observation
  "supports", // document -> statement
  "about", // question -> evidence
  "interprets", // assumption -> observation
] as const;
export type RelationType = (typeof RELATION_TYPES)[number];

export const ChangeStatus = z.enum(["improving", "unchanged", "worsening", "uncertain"]);
export type ChangeStatus = z.infer<typeof ChangeStatus>;

export const SizeSchema = z.object({
  value: z.number().positive().max(1000),
  unit: z.enum(["mm", "cm", "in"]),
  measuredBy: z.enum(["self", "clinician"]),
});
export type Size = z.infer<typeof SizeSchema>;

export const ObservationContent = z.object({
  what: z.string().min(1).max(500),
  region: z.string().nullable(),
  side: z.enum(["left", "right", "both", "middle", "unsure"]).nullable().default(null),
  noticedWhen: z.string().max(200).nullable().default(null),
  activity: z.string().max(300).nullable().default(null),
  changing: z.enum(["growing", "shrinking", "same", "comes-and-goes", "unsure"]).nullable().default(null),
  pain: z.enum(["none", "mild", "moderate", "severe", "unsure"]).nullable().default(null),
  dailyImpact: z.enum(["none", "some", "a-lot", "unsure"]).nullable().default(null),
  soughtCare: z.enum(["no", "yes", "planning", "unsure"]).nullable().default(null),
  size: SizeSchema.nullable().default(null),
  notes: z.string().max(2000).nullable().default(null),
});
export type ObservationContent = z.infer<typeof ObservationContent>;

export const TextContent = z.object({ text: z.string().min(1).max(2000) });

export const EncounterContent = z.object({
  date: z.string().nullable(), // ISO date (yyyy-mm-dd) or null when unknown
  dateConfirmed: z.boolean().default(false),
  providerType: z.string().max(120).nullable(),
  setting: z.string().max(160).nullable().default(null),
  reason: z.string().max(500).nullable().default(null),
  /** Encounter Accountability Ledger — all optional; never invented. */
  facilityName: z.string().max(160).nullable().default(null),
  facilityAddress: z.string().max(300).nullable().default(null),
  providerName: z.string().max(120).nullable().default(null),
  followUpContact: z.string().max(200).nullable().default(null),
  /** Does the person have access to the clinician's own notes/visit summary? */
  notesAvailable: z.enum(["yes", "no", "unknown"]).default("unknown"),
  captureMethod: z.enum(["voice", "text", "document", "seed", "conversation"]).default("text"),
  extractedBy: z.enum(["claude", "rules", "manual"]).default("manual"),
});
export type EncounterContent = z.infer<typeof EncounterContent>;

export const CheckinContent = z.object({
  status: ChangeStatus,
  managementHelped: z.enum(["yes", "partly", "no", "unsure", "not-applicable"]).default("unsure"),
  followedInstructions: z.enum(["yes", "partly", "no", "unsure", "not-applicable"]).default("unsure"),
  newObservations: z.string().max(1000).nullable().default(null),
  note: z.string().max(2000).nullable().default(null),
  remember: z.string().max(1000).nullable().default(null),
  size: SizeSchema.nullable().default(null),
  /** Interpretation of free text (Service 5). The original words are kept in originalText. */
  interpreted: z
    .object({
      textSignals: z.array(ChangeStatus).default([]),
      newObservationMentioned: z.boolean().default(false),
      conflict: z.boolean().default(false),
      engine: z.enum(["claude", "rules"]).default("rules"),
    })
    .nullable()
    .default(null),
});
export type CheckinContent = z.infer<typeof CheckinContent>;

export const QuestionContent = z.object({
  text: z.string().min(1).max(500),
  status: z.enum(["open", "answered"]).default("open"),
  origin: z.enum(["user", "gap-engine"]).default("user"),
  answer: z.string().max(2000).nullable().default(null),
});

export const DocumentContent = z.object({
  documentId: z.string(),
  filename: z.string(),
  label: z.string().max(200).nullable().default(null),
});

export interface EvidenceRecord {
  id: string;
  concernId: string;
  profileId: string;
  kind: EvidenceKind;
  occurredAt: string | null; // when it happened (may be unknown)
  recordedAt: string; // when it was written into BodyStory
  sourceType: SourceType;
  author: string; // "You", "BodyStory", or a named profile
  verification: Verification;
  uncertainty: string | null;
  content: Record<string, unknown>;
  originalText: string | null;
  documentId: string | null;
  synthetic: boolean;
  revisions: number;
}

export interface Relation {
  id: string;
  fromId: string;
  toId: string;
  type: RelationType;
}

export const TEMPLATES = ["lump-swelling", "injury", "fatigue", "skin", "joint", "urinary", "headache", "digestive", "general"] as const;
export type ConcernTemplate = (typeof TEMPLATES)[number];

export interface Concern {
  id: string;
  profileId: string;
  title: string;
  region: RegionId | null;
  template: ConcernTemplate;
  status: "active" | "resolved" | "archived";
  synthetic: boolean;
  scenario: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Schedule {
  id: string;
  concernId: string;
  profileId: string;
  dueAt: string;
  basis: "clinician_instruction" | "user_selected";
  basisEvidenceId: string | null;
  label: string;
  status: "scheduled" | "completed" | "dismissed";
  createdAt: string;
  completedAt: string | null;
  responseEvidenceId: string | null;
}

export interface ConcernBundle {
  concern: Concern;
  evidence: EvidenceRecord[];
  relations: Relation[];
  schedules: Schedule[];
  documents: { id: string; filename: string; mime: string; size: number; extractionStatus: string; uploadedAt: string }[];
}

export const CHANGE_LABEL: Record<ChangeStatus, string> = {
  improving: "Improving",
  unchanged: "About the same",
  worsening: "Getting worse",
  uncertain: "Not sure",
};

export function formatSize(s: Size | null | undefined): string | null {
  if (!s) return null;
  return `${s.value} ${s.unit} (${s.measuredBy === "self" ? "self-measured" : "clinician-measured"})`;
}
