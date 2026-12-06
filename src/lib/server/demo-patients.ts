import "server-only";
// DEVELOPMENT-ONLY demo patients. Everything here is SYNTHETIC: fictional people, fictional clinics
// (marked "fictional"), no real outcomes and no diagnoses. Used to demonstrate the Health Garden.
import { addEvidence, addProfile, addSchedule, createConcern, getBundle, listConcerns, relate, updateConcern, type NewEvidence } from "./repo";
import { db, tx } from "./db";
import { MEANINGFUL } from "../engine/garden";
import type { ConcernTemplate } from "../domain";
import type { RegionId } from "../anatomy-types";

type Step = (ctx: Ctx) => void;
interface Ctx { add: (e: Omit<NewEvidence, "recordedAt" | "author">, linkTo?: { id: string; rel: Parameters<typeof relate>[3] }) => { id: string }; visit: (v: Visit) => { id: string; mgmt: string[] }; checkin: (status: string, note: string, extra?: Record<string, unknown>) => { id: string }; firstObs: () => string | null }
interface Visit { provider: string; facility: string; setting: string; providerName?: string; reason?: string; assess?: string; manage?: string[]; expect?: string; follow?: string; contact?: string; notes: "yes" | "no" | "unknown" }

export const DEMO_PATIENTS = {
  mark: {
    name: "Mark (demo)",
    story: { title: "Lump under my left arm", template: "lump-swelling" as ConcernTemplate, region: "underarm" as RegionId },
    base: [(c) => {
      const o = c.add({ kind: "observation", sourceType: "patient_observation", content: { what: "Egg-shaped lump under the left arm", region: "underarm", side: "left", noticedWhen: "Last week", activity: "doing push-ups", changing: "unsure", pain: "none", dailyImpact: "none", soughtCare: "no", size: null, notes: null }, originalText: "I found an egg-shaped lump under my left arm while doing push-ups. It doesn't hurt. I think I pulled a muscle." });
      c.add({ kind: "assumption", sourceType: "patient_observation", content: { text: "Pulled muscle" }, uncertainty: "Your interpretation — not confirmed" }, { id: o.id, rel: "interprets" });
    }] as Step[],
    steps: [
      (c) => c.visit({ provider: "Physical therapist", facility: "Riverside Sports Walk-in Clinic (fictional)", setting: "Sports walk-in clinic", reason: "Lump under left arm", assess: "Possibly a muscle strain", manage: ["Ice the area"], notes: "no" }),
      (c) => c.checkin("unchanged", "About the same. Still icing it."),
      (c) => c.checkin("worsening", "It's bigger than before even though I've kept icing it.", { managementHelped: "no", followedInstructions: "yes" }),
      (c) => c.visit({ provider: "Primary care doctor", providerName: "Dr. Lena Ortiz (fictional)", facility: "Maple Street Family Practice (fictional)", setting: "Primary care", reason: "Growing lump under left arm", assess: "Needs further evaluation", manage: ["Ultrasound requested"], follow: "Review results in 1 week", contact: "Clinic nurse line", notes: "yes" }),
      (c) => c.checkin("uncertain", "Had the ultrasound. Waiting to hear back."),
      (c) => c.visit({ provider: "Primary care doctor", providerName: "Dr. Lena Ortiz (fictional)", facility: "Maple Street Family Practice (fictional)", setting: "Primary care", reason: "Ultrasound results", assess: "Results discussed; referral made", manage: ["Specialist referral"], follow: "Specialist appointment in 2 weeks", notes: "yes" }),
    ] as Step[],
  },
  emma: {
    name: "Emma (demo)",
    story: { title: "Right knee pain after soccer", template: "joint" as ConcernTemplate, region: "knee" as RegionId },
    base: [(c) => {
      c.add({ kind: "observation", sourceType: "patient_observation", content: { what: "Pain on the inside of the right knee", region: "knee", side: "right", noticedWhen: "Saturday", activity: "playing soccer", changing: "same", pain: "moderate", dailyImpact: "some", soughtCare: "no", size: null, notes: "Can walk, stairs hurt." }, originalText: "My right knee has hurt since I twisted it playing soccer on Saturday. I can walk but stairs hurt." });
    }] as Step[],
    steps: [
      (c) => c.visit({ provider: "Sports medicine physician", facility: "Lakeside Sports Medicine (fictional)", setting: "Sports medicine clinic", reason: "Right knee pain after a twist", assess: "Possibly a knee ligament sprain", manage: ["Relative rest from sport", "Strengthening exercises"], expect: "Should improve over 4 to 6 weeks", follow: "Return in 2 weeks", contact: "Front desk", notes: "yes" }),
      (c) => c.checkin("improving", "Stairs are a bit easier.", { managementHelped: "partly", followedInstructions: "yes" }),
      (c) => c.checkin("improving", "Walking normally now. Doing the exercises.", { managementHelped: "yes", followedInstructions: "yes" }),
      (c) => c.visit({ provider: "Physical therapist", facility: "Lakeside Sports Medicine (fictional)", setting: "Physical therapy", reason: "Two-week follow-up", assess: "Recovering as expected", manage: ["Progress to light jogging"], expect: "Back to sport in about 3 weeks", notes: "yes" }),
      (c) => c.checkin("improving", "Light jogging felt fine.", { managementHelped: "yes", followedInstructions: "yes" }),
      (c) => c.checkin("improving", "Back at practice, no pain.", { managementHelped: "yes", followedInstructions: "yes" }),
    ] as Step[],
  },
  james: {
    name: "James (demo)",
    story: { title: "Blood in my urine", template: "urinary" as ConcernTemplate, region: null },
    base: [(c) => {
      c.add({ kind: "observation", sourceType: "patient_observation", content: { what: "Blood noticed in urine", region: null, side: null, noticedWhen: "This morning", activity: null, changing: "unsure", pain: "none", dailyImpact: "none", soughtCare: "no", size: null, notes: "Where seen: in my urine. Happened once." }, originalText: "I saw blood in my urine this morning. It only happened once and it didn't hurt." });
    }] as Step[],
    steps: [
      (c) => c.visit({ provider: "Urgent care clinician", facility: "Northside Urgent Care (fictional)", setting: "Urgent care", reason: "Blood in urine once", manage: ["Urine test"], follow: "See primary care within 1 week", contact: "Primary care office", notes: "yes" }),
      (c) => c.checkin("unchanged", "Haven't seen it again."),
      (c) => c.visit({ provider: "Primary care doctor", facility: "Oak Hill Medical Group (fictional)", setting: "Primary care", reason: "Follow-up after urgent care", assess: "Further tests needed to find the cause", manage: ["Repeat urine test", "Imaging requested"], follow: "Results review in 2 weeks", notes: "yes" }),
      (c) => c.checkin("unchanged", "Tests done. Waiting for the results appointment."),
      (c) => c.visit({ provider: "Primary care doctor", facility: "Oak Hill Medical Group (fictional)", setting: "Primary care", reason: "Results review", assess: "Results discussed", manage: ["Referral to a specialist"], follow: "Specialist visit next month", notes: "yes" }),
    ] as Step[],
  },
} satisfies Record<string, { name: string; story: { title: string; template: ConcernTemplate; region: RegionId | null }; base: Step[]; steps: Step[] }>;
export type DemoKey = keyof typeof DEMO_PATIENTS;

const day = 864e5;

function ctxFor(profileId: string, concernId: string, author: string, at: () => string): Ctx {
  const add: Ctx["add"] = (e, linkTo) => {
    const t = at();
    const r = addEvidence(profileId, concernId, { ...e, occurredAt: e.occurredAt ?? t, recordedAt: t, author, synthetic: true } as NewEvidence);
    if (linkTo) relate(concernId, r.id, linkTo.id, linkTo.rel);
    return r;
  };
  const firstObs = () => getBundle(profileId, concernId).evidence.find((e) => e.kind === "observation")?.id ?? null;
  return {
    add,
    firstObs,
    visit: (v) => {
      const t = at();
      const enc = add({ kind: "encounter", sourceType: v.notes === "yes" ? "clinical_document" : "patient_recollection", content: { date: t.slice(0, 10), dateConfirmed: true, providerType: v.provider, setting: v.setting, reason: v.reason ?? null, facilityName: v.facility, facilityAddress: null, providerName: v.providerName ?? null, followUpContact: v.contact ?? null, notesAvailable: v.notes, captureMethod: "seed", extractedBy: "manual" } });
      const src = v.notes === "yes" ? "clinical_document" : "patient_recollection";
      const child = (kind: NewEvidence["kind"], text: string | undefined, rel: Parameters<typeof relate>[3]) => (text ? add({ kind, sourceType: src, content: { text } }, { id: enc.id, rel }).id : null);
      child("assessment", v.assess, "assessed_during");
      const mgmt = (v.manage ?? []).map((m) => child("management", m, "recommended_during")!).filter(Boolean);
      child("recovery_expectation", v.expect, "expected_after");
      child("follow_up", v.follow, "follow_up_from");
      const o = firstObs(); if (o) relate(concernId, enc.id, o, "discusses");
      return { id: enc.id, mgmt };
    },
    checkin: (status, note, extra = {}) => add({ kind: "checkin", sourceType: "patient_observation", content: { status, managementHelped: "unsure", followedInstructions: "unsure", newObservations: null, note, remember: null, size: null, interpreted: null, ...extra }, originalText: note }),
  };
}

/** Creates (or recreates) the three demo profiles under this account, each with one synthetic story. */
export function seedDemoPatients(userId: string, now: Date) {
  return tx(() => {
    const existing = db().prepare(`SELECT id FROM profiles WHERE user_id = ? AND relationship = 'demo'`).all(userId) as { id: string }[];
    for (const p of existing) db().prepare(`DELETE FROM profiles WHERE id = ?`).run(p.id);
    const out: Record<string, { profileId: string; concernId: string }> = {};
    for (const [key, d] of Object.entries(DEMO_PATIENTS)) {
      const profileId = addProfile(userId, d.name, "demo", "Synthetic demo patient");
      const t0 = new Date(now.getTime() - 2 * day).toISOString();
      const c = createConcern(profileId, { title: d.story.title, region: d.story.region, template: d.story.template, synthetic: true, scenario: `demo:${key}`, at: t0 });
      const ctx = ctxFor(profileId, c.id, d.name, () => t0);
      for (const b of d.base) b(ctx);
      addSchedule(profileId, c.id, { dueAt: new Date(now.getTime() + 3 * day).toISOString(), basis: "user_selected", label: `Check in: ${d.story.title}`, createdAt: t0 });
      out[key] = { profileId, concernId: c.id };
    }
    return out;
  });
}

/** Adds the next scripted event to a demo story so its plant grows. Returns false when the script is finished. */
export function advanceDemoStory(profileId: string, now: Date): { advanced: boolean; step: number; total: number } {
  const c = listConcerns(profileId).find((x) => x.scenario?.startsWith("demo:"));
  if (!c) return { advanced: false, step: 0, total: 0 };
  const key = c.scenario!.slice(5) as DemoKey;
  const d = DEMO_PATIENTS[key];
  const b = getBundle(profileId, c.id);
  const baseCount = d.base.length; // each base step records one meaningful event (the first observation)
  const done = b.evidence.filter((e) => MEANINGFUL.includes(e.kind)).length - baseCount;
  if (done >= d.steps.length) return { advanced: false, step: done, total: d.steps.length };
  tx(() => d.steps[done](ctxFor(profileId, c.id, d.name, () => now.toISOString())));
  if (done + 1 === d.steps.length && key === "emma") updateConcern(profileId, c.id, { status: "resolved" });
  return { advanced: true, step: done + 1, total: d.steps.length };
}
