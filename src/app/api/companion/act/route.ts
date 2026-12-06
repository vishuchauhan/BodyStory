import { z } from "zod";
import { route, body } from "@/lib/server/http";
import { Draft } from "@/lib/companion/types";
import { addCheckin, addEncounter, addObservation, addQuestions, createStory, scheduleReminder } from "@/lib/companion/persist";

// Controlled Companion actions. Each one is: authenticated → validated → profile-scoped → confirmed by
// the person in the UI before the request is sent. Nothing here contacts a clinician or shares data.
const Q = z.array(z.string().trim().min(1).max(500)).max(10).default([]);
const Action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("create_story"), draft: Draft, title: z.string().trim().max(80).nullable().default(null), reminderInDays: z.number().int().min(1).max(90).nullable().default(null) }),
  z.object({ type: z.literal("add_observation"), concernId: z.string().max(64), draft: Draft }),
  z.object({ type: z.literal("add_encounter"), concernId: z.string().max(64), draft: Draft, followUpReminder: z.boolean().default(false), questions: Q }),
  z.object({ type: z.literal("add_checkin"), concernId: z.string().max(64), draft: Draft, nextInDays: z.number().int().min(1).max(90).nullable().default(null) }),
  z.object({ type: z.literal("add_questions"), concernId: z.string().max(64), questions: Q }),
  z.object({ type: z.literal("schedule_reminder"), concernId: z.string().max(64), inDays: z.number().min(1).max(180), label: z.string().trim().min(1).max(120), basis: z.enum(["clinician_instruction", "user_selected"]).default("user_selected") }),
]);

export const POST = route(async (req, s) => {
  const a = await body(req, Action);
  switch (a.type) {
    case "create_story": return { ok: true, ...createStory(s, a.draft, a.title, a.reminderInDays) };
    case "add_observation": return { ok: true, concernId: a.concernId, ...addObservation(s, a.concernId, a.draft) };
    case "add_encounter": return { ok: true, concernId: a.concernId, ...addEncounter(s, a.concernId, a.draft, { followUpReminder: a.followUpReminder, questions: a.questions }) };
    case "add_checkin": return { ok: true, concernId: a.concernId, ...(await addCheckin(s, a.concernId, a.draft, a.nextInDays)) };
    case "add_questions": return { ok: true, concernId: a.concernId, ids: addQuestions(s, a.concernId, a.questions) };
    case "schedule_reminder": return { ok: true, concernId: a.concernId, schedule: scheduleReminder(s, a.concernId, a.inDays, a.label, a.basis) };
  }
});
