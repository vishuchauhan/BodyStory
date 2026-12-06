import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { devToolsEnabled, HttpError, nowFor, setTimeOffset, timeOffset } from "@/lib/server/session";
import { resetProfileData } from "@/lib/server/repo";
import { seedScenario, SCENARIOS, type ScenarioKey } from "@/lib/server/seed";
import { advanceDemoStory, seedDemoPatients } from "@/lib/server/demo-patients";

// DEVELOPMENT-ONLY tools: simulated time travel, reset, synthetic scenario seeding.
const Input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("advance"), days: z.number().min(0.01).max(365) }),
  z.object({ action: z.literal("reset-time") }),
  z.object({ action: z.literal("reset") }),
  z.object({ action: z.literal("seed-patients") }),
  z.object({ action: z.literal("advance-demo"), profileId: z.string().max(64) }),
  z.object({ action: z.literal("seed"), scenario: z.enum(Object.keys(SCENARIOS) as [ScenarioKey, ...ScenarioKey[]]) }),
]);

export const POST = route(async (req, s) => {
  if (!devToolsEnabled()) throw new HttpError(404, "Not found");
  const input = await body(req, Input);
  if (input.action === "advance") setTimeOffset(s.user.id, timeOffset(s.user.id) + input.days * 864e5);
  if (input.action === "reset-time") setTimeOffset(s.user.id, 0);
  if (input.action === "reset") { resetProfileData(s.profile.id); setTimeOffset(s.user.id, 0); }
  if (input.action === "seed-patients") return { patients: seedDemoPatients(s.user.id, nowFor(s.user.id)) };
  if (input.action === "advance-demo") {
    // only the signed-in account's own demo profiles
    if (!s.profiles.some((p) => p.id === input.profileId && p.relationship === "demo")) throw new HttpError(404, "Demo profile not found");
    return advanceDemoStory(input.profileId, nowFor(s.user.id));
  }
  if (input.action === "seed") return { concernId: seedScenario(s.profile.id, input.scenario, nowFor(s.user.id)).id };
  return { offsetMs: timeOffset(s.user.id), now: nowFor(s.user.id).toISOString() };
});
