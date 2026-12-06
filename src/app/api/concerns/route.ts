import { z } from "zod";
import { route } from "@/lib/server/http";
import { ObservationContent, TEMPLATES } from "@/lib/domain";
import { REGION_IDS } from "@/lib/anatomy-types";
import { addEvidence, addSchedule, createConcern, relate } from "@/lib/server/repo";
import { tx } from "@/lib/server/db";
import { nowFor } from "@/lib/server/session";
import { seedScenario, SCENARIOS, type ScenarioKey } from "@/lib/server/seed";

const Create = z.object({
  title: z.string().trim().min(1).max(80),
  region: z.enum(REGION_IDS as [string, ...string[]]).nullable(),
  template: z.enum(TEMPLATES),
  observation: ObservationContent,
  originalText: z.string().max(2000).nullable().default(null),
  assumption: z.string().trim().max(300).nullable().default(null),
  context: z.string().trim().max(1000).nullable().default(null),
  reminderInDays: z.number().int().min(1).max(90).nullable().default(null),
});

export const POST = route(async (req, s) => {
  const raw = await req.json();
  if (raw?.scenario) {
    const key = z.enum(Object.keys(SCENARIOS) as [ScenarioKey, ...ScenarioKey[]]).parse(raw.scenario);
    const c = seedScenario(s.profile.id, key, nowFor(s.user.id));
    return { concernId: c.id };
  }
  const input = Create.parse(raw);
  const now = nowFor(s.user.id).toISOString();
  return tx(() => {
    const c = createConcern(s.profile.id, { title: input.title, region: input.region as never, template: input.template, at: now });
    const o = addEvidence(s.profile.id, c.id, { kind: "observation", sourceType: "patient_observation", content: input.observation, originalText: input.originalText, occurredAt: now, recordedAt: now, author: s.profile.name });
    if (input.assumption) {
      const a = addEvidence(s.profile.id, c.id, { kind: "assumption", sourceType: "patient_observation", content: { text: input.assumption }, recordedAt: now, occurredAt: now, author: s.profile.name, uncertainty: "Your interpretation — not confirmed" });
      relate(c.id, a.id, o.id, "interprets");
    }
    if (input.context) addEvidence(s.profile.id, c.id, { kind: "context", sourceType: "patient_observation", content: { text: input.context }, recordedAt: now, occurredAt: now, author: s.profile.name });
    if (input.reminderInDays) {
      addSchedule(s.profile.id, c.id, { dueAt: new Date(new Date(now).getTime() + input.reminderInDays * 864e5).toISOString(), basis: "user_selected", label: `Check in: ${input.title}`, createdAt: now });
    }
    return { concernId: c.id };
  });
});
