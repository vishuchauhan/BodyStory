// BodyStory Companion — shared types (client + server).
import { z } from "zod";

export const Intent = z.enum([
  "new_observation", "update_existing", "encounter", "recovery_update",
  "body_question", "physician_questions", "find_care", "summary", "other",
]);
export type Intent = z.infer<typeof Intent>;

/** A captured value: what it is, the exact words it came from, and how it was captured. */
export const Slot = z.object({
  value: z.string().max(600).nullable(),
  quote: z.string().max(600).nullable(),
  via: z.enum(["said", "chip", "edited"]).nullable(),
});
export type Slot = z.infer<typeof Slot>;
export const EMPTY: Slot = { value: null, quote: null, via: null };

export const OBS_FIELDS = ["what", "noticedWhen", "activity", "changing", "pain", "appearance", "impact", "associated", "assumption", "care", "repeat", "clarify"] as const;
export const ENC_FIELDS = ["date", "facilityName", "facilityType", "providerName", "providerRole", "reason", "assessment", "management", "recoveryExpectation", "followUp", "followUpContact", "visitSummary"] as const;
export const CHK_FIELDS = ["status", "managementHelped", "newObservations", "evaluated", "note"] as const;
export type ObsField = (typeof OBS_FIELDS)[number];
export type EncField = (typeof ENC_FIELDS)[number];
export type ChkField = (typeof CHK_FIELDS)[number];

const slots = <T extends readonly string[]>(keys: T) =>
  z.object(Object.fromEntries(keys.map((k) => [k, Slot.default(EMPTY)])) as { [K in T[number]]: z.ZodDefault<typeof Slot> });

export const Draft = z.object({
  intent: Intent.default("new_observation"),
  template: z.string().max(40).nullable().default(null),
  region: z.string().max(40).nullable().default(null),
  side: z.string().max(20).nullable().default(null),
  obs: slots(OBS_FIELDS).prefault({}),
  enc: slots(ENC_FIELDS).prefault({}),
  chk: slots(CHK_FIELDS).prefault({}),
  /** question ids the person answered or chose to skip ("I'm not sure" counts as answered) */
  answered: z.array(z.string().max(60)).max(80).default([]),
  skipped: z.array(z.string().max(60)).max(80).default([]),
  /** statements that disagree with something said earlier — both are kept */
  conflicts: z.array(z.object({ section: z.string(), field: z.string(), earlier: z.string(), later: z.string() })).max(20).default([]),
  /** everything the person said in this conversation, verbatim */
  statements: z.array(z.string().max(2000)).max(60).default([]),
  /** education topics already shown, so they aren't repeated */
  shownEdu: z.array(z.string().max(60)).max(40).default([]),
});
export type Draft = z.infer<typeof Draft>;
export const emptyDraft = (): Draft => Draft.parse({});

export interface Chip { label: string; value: string }
export interface Question {
  id: string;
  ask: string;
  section: "obs" | "enc" | "chk";
  field: string;
  chips?: Chip[];
  optional?: boolean;
  /** required by the reviewed protocol — never silently dropped */
  safetyCritical?: boolean;
  hint?: string;
}

export type CompanionAction =
  | { type: "save_story"; label: string }
  | { type: "save_encounter"; label: string; concernId: string }
  | { type: "save_checkin"; label: string; concernId: string }
  | { type: "save_observation"; label: string; concernId: string }
  | { type: "new_story"; label: string }
  | { type: "open_region"; label: string; region: string }
  | { type: "find_care"; label: string; level: string | null }
  | { type: "open_story"; label: string; concernId: string; tab?: string }
  | { type: "open_summary"; label: string; concernId: string }
  | { type: "open_questions"; label: string; concernId: string };

export interface TurnMessage { role: "user" | "companion"; text: string }
