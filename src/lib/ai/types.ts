// Model-independent service interfaces. Every extracted value carries the exact
// quote it came from; values whose quote is not found in the source are dropped
// (grounding check) so nothing is invented.
import { z } from "zod";

export const Engine = z.enum(["claude", "rules"]);
export type Engine = z.infer<typeof Engine>;

export const Field = z.object({
  value: z.string().nullable(),
  quote: z.string().nullable(),
});
export type Field = z.infer<typeof Field>;

export const ObservationDraft = z.object({
  what: Field,
  region: z.string().nullable(),
  side: z.enum(["left", "right", "both", "middle", "unsure"]).nullable(),
  noticedWhen: Field,
  activity: Field,
  changing: z.enum(["growing", "shrinking", "same", "comes-and-goes", "unsure"]).nullable(),
  pain: z.enum(["none", "mild", "moderate", "severe", "unsure"]).nullable(),
  assumption: Field,
});
export type ObservationDraft = z.infer<typeof ObservationDraft>;

export const EncounterDraft = z.object({
  date: Field, // value is yyyy-mm-dd when it can be determined from the text
  providerType: Field,
  setting: Field,
  reason: Field,
  assessment: Field,
  management: z.array(Field),
  recoveryExpectation: Field,
  followUp: Field,
  reassessment: Field,
  questions: z.array(z.string()),
  /** things the person said they couldn't remember / weren't sure about */
  uncertainties: z.array(z.string()),
});
export type EncounterDraft = z.infer<typeof EncounterDraft>;

export const CheckinInterpretation = z.object({
  textSignals: z.array(z.enum(["improving", "unchanged", "worsening", "uncertain"])),
  newObservationMentioned: z.boolean(),
  sizeMentioned: Field,
});
export type CheckinInterpretation = z.infer<typeof CheckinInterpretation>;

export interface AIResult<T> {
  data: T;
  engine: Engine;
  /** fields removed because they could not be found in the source text */
  ungrounded: string[];
  notice: string;
}

export const ENGINE_NOTICE: Record<Engine, string> = {
  claude: "Extracted with Claude (generative AI) from your words. Check every field — nothing is saved until you confirm.",
  rules: "Extracted by BodyStory's rule-based demonstration engine (pattern matching, not generative AI). Check every field — nothing is saved until you confirm.",
};
