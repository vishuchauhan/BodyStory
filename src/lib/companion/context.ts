import "server-only";
// Builds the Companion's memory of one story from the profile-scoped evidence ledger.
import type { ConcernBundle } from "../domain";
import type { StoryContext } from "./engine";

const txt = (c: Record<string, unknown>) => (typeof c.text === "string" ? c.text : typeof c.what === "string" ? c.what : null);

export function storyContext(b: ConcernBundle): StoryContext {
  const ev = b.evidence;
  const words = ev.map((e) => e.originalText ?? txt(e.content)).filter(Boolean) as string[];
  const memory: string[] = [];
  const obs = ev.find((e) => e.kind === "observation");
  if (obs) memory.push(`You first described: ${String(obs.content.what ?? "an observation")}${obs.occurredAt ? ` (${obs.occurredAt.slice(0, 10)})` : ""}`);
  const encs = ev.filter((e) => e.kind === "encounter");
  for (const e of encs.slice(-2)) {
    const c = e.content as Record<string, string | null>;
    memory.push(`Visit${c.date ? ` on ${c.date}` : ""}: ${[c.providerType, c.facilityName ?? c.setting].filter(Boolean).join(" at ") || "details not recorded"}`);
  }
  const mg = ev.filter((e) => e.kind === "management").map((e) => txt(e.content)).filter(Boolean);
  if (mg.length) memory.push(`Recommended: ${mg.slice(-3).join("; ")}`);
  const fu = [...ev].reverse().find((e) => e.kind === "follow_up");
  if (fu) memory.push(`Follow-up plan: ${txt(fu.content)}`);
  const chk = [...ev].reverse().find((e) => e.kind === "checkin");
  if (chk) memory.push(`Last check-in (${chk.recordedAt.slice(0, 10)}): ${String(chk.content.status)}`);
  return {
    concernId: b.concern.id,
    title: b.concern.title,
    region: b.concern.region,
    template: b.concern.template,
    hasManagement: mg.length > 0,
    hasEncounter: encs.length > 0,
    text: words.join(". ").slice(0, 8000),
    memory,
  };
}
