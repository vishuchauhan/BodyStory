// Health Garden: each story is a plant. Growth comes ONLY from meaningful saved events
// (observations, visits, check-ins, documents). It never reflects urgency or how well a body is
// recovering, and plants never wilt or die. No points, streaks or rewards.
import type { ConcernBundle, ConcernTemplate, EvidenceKind } from "../domain";

export type PlantVariant = "leafy" | "fern" | "tulip" | "daisy";
export type GrowthStage = 1 | 2 | 3 | 4;

export const MEANINGFUL: EvidenceKind[] = ["observation", "encounter", "checkin", "document"];

export const STAGE_LABEL: Record<GrowthStage, string> = { 1: "Sprout", 2: "Seedling", 3: "Growing", 4: "Flowering" };

export const GARDEN_NOTE = "Your plant represents your documented health story, not how well your body is recovering.";

export function variantFor(t: ConcernTemplate): PlantVariant {
  if (t === "joint" || t === "injury") return "fern";
  if (t === "urinary" || t === "digestive") return "tulip";
  if (t === "skin" || t === "headache" || t === "fatigue") return "daisy";
  return "leafy";
}

/** 1 sprout (story begun) → 2 seedling (2+ events) → 3 growing (a visit + an update, or 4+ events) → 4 flowering (7+ events, or resolved with 3+). */
export function stageFor(eventCount: number, opts: { hasEncounter: boolean; hasCheckin: boolean; resolved: boolean }): GrowthStage {
  if (eventCount >= 7 || (opts.resolved && eventCount >= 3)) return 4;
  if ((opts.hasEncounter && opts.hasCheckin) || eventCount >= 4) return 3;
  if (eventCount >= 2) return 2;
  return 1;
}

export interface GardenPlant {
  id: string;
  title: string;
  variant: PlantVariant;
  stage: GrowthStage;
  events: number;
  status: "active" | "resolved" | "archived";
  latest: { kind: EvidenceKind; label: string; at: string } | null;
  nextCheckin: { id: string; dueAt: string; due: boolean; clinician: boolean } | null;
  synthetic: boolean;
}

const KIND_WORD: Partial<Record<EvidenceKind, string>> = { observation: "Observation", encounter: "Visit recorded", checkin: "Check-in", document: "Document added" };

export function plantFor(b: ConcernBundle, now: Date): GardenPlant {
  const ev = b.evidence.filter((e) => MEANINGFUL.includes(e.kind));
  const last = [...ev].sort((x, y) => x.recordedAt.localeCompare(y.recordedAt)).at(-1) ?? null;
  const next = b.schedules.filter((s) => s.status === "scheduled").sort((x, y) => x.dueAt.localeCompare(y.dueAt))[0] ?? null;
  return {
    id: b.concern.id,
    title: b.concern.title,
    variant: variantFor(b.concern.template),
    stage: stageFor(ev.length, { hasEncounter: ev.some((e) => e.kind === "encounter"), hasCheckin: ev.some((e) => e.kind === "checkin"), resolved: b.concern.status === "resolved" }),
    events: ev.length,
    status: b.concern.status,
    latest: last ? { kind: last.kind, label: KIND_WORD[last.kind] ?? last.kind, at: last.recordedAt } : null,
    nextCheckin: next ? { id: next.id, dueAt: next.dueAt, due: new Date(next.dueAt) <= now, clinician: next.basis === "clinician_instruction" } : null,
    synthetic: b.concern.synthetic,
  };
}
