// Selects reviewed education topics + safety guidance for an in-progress observation (client-safe).
import type { SafetyGuidance } from "../content/education";
import { assessSafety } from "./protocols";
import type { ConcernTemplate } from "../domain";

export interface ObsAnswers {
  what: string | null;
  activity: string | null;
  changing: string | null;
  pain: string | null;
  assumption: string | null;
  freeText: string | null;
  template: ConcernTemplate;
}

export function selectEducation(a: ObsAnswers): { topics: string[]; safety: SafetyGuidance[] } {
  const topics: string[] = [];
  const isLump = a.template === "lump-swelling";
  if (a.activity) topics.push("timing-not-cause");
  if (a.pain === "none" && isLump) topics.push("painless-can-matter");
  if (a.assumption) topics.push("symptom-not-diagnosis");
  if (a.changing === "growing") topics.push("new-change-reassess");
  if (a.changing === "growing" && isLump) topics.push("growing-lump-evaluation");
  if (a.template === "fatigue") topics.push("fatigue-pattern");
  if (a.template === "skin") topics.push("skin-change");
  if (!topics.length) topics.push("symptom-not-diagnosis");
  const safety: SafetyGuidance[] = assessSafety({ template: a.template, text: [a.what, a.freeText].filter(Boolean).join(". "), growing: a.changing === "growing", worsening: a.changing === "growing" });
  return { topics: [...new Set(topics)], safety };
}
