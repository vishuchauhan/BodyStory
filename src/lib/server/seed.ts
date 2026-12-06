import "server-only";
import { addEvidence, addSchedule, completeSchedule, createConcern, relate, type NewEvidence } from "./repo";
import { tx } from "./db";
import type { ConcernTemplate } from "../domain";
import type { RegionId } from "../anatomy-types";

// Synthetic demonstration scenarios. All clearly labelled synthetic; no real patient data.

export const SCENARIOS = {
  A: { title: "Underarm swelling", blurb: "Painless underarm lump noticed during push-ups, assumed to be a pulled muscle; physical therapy, icing, and continued growth.", template: "lump-swelling", region: "underarm" },
  B: { title: "Calf strain from running", blurb: "An ordinary running injury with clinician-directed management that steadily improves.", template: "injury", region: "leg" },
  C: { title: "Persistent tiredness", blurb: "A student attributes fatigue to a busy schedule; observation and explanation kept apart.", template: "fatigue", region: null },
  D: { title: "Knee pain across several clinics", blurb: "Three providers, different documents and recommendations, linked to one concern.", template: "joint", region: "knee" },
  E: { title: "Shoulder recovery — follow-up unclear", blurb: "Management remembered, but not the follow-up instructions.", template: "injury", region: "shoulder" },
  F: { title: "Ankle swelling — mixed signals", blurb: "A check-in says 'improving' while the person's own words describe new swelling.", template: "injury", region: "ankle-foot" },
} as const satisfies Record<string, { title: string; blurb: string; template: ConcernTemplate; region: RegionId | null }>;
export type ScenarioKey = keyof typeof SCENARIOS;

const day = 864e5;

export function seedScenario(profileId: string, key: ScenarioKey, now = new Date()) {
  const ago = (d: number) => new Date(now.getTime() - d * day).toISOString();
  const dateAgo = (d: number) => ago(d).slice(0, 10);
  const meta = SCENARIOS[key];
  return tx(() => {
    const c = createConcern(profileId, { title: meta.title, region: meta.region, template: meta.template, synthetic: true, scenario: key, at: ago(200) });
    const add = (e: NewEvidence, at: number) => addEvidence(profileId, c.id, { ...e, occurredAt: e.occurredAt ?? ago(at), recordedAt: ago(at), synthetic: true });
    const visit = (at: number, provider: string, setting: string | null, notes: "yes" | "no" | "unknown", parts: { assess?: string; manage?: string[]; expect?: string; follow?: string; reassess?: string }, source: "patient_recollection" | "clinical_document" = "patient_recollection", obsId?: string) => {
      const enc = add({ kind: "encounter", sourceType: source, content: { date: dateAgo(at), dateConfirmed: true, providerType: provider, setting, reason: null, notesAvailable: notes, captureMethod: "seed", extractedBy: "manual" } }, at);
      const link = (kind: NewEvidence["kind"], text: string | undefined, rel: Parameters<typeof relate>[3]) => {
        if (!text) return;
        const e = add({ kind, sourceType: source, content: { text } }, at);
        relate(c.id, e.id, enc.id, rel);
        return e;
      };
      link("assessment", parts.assess, "assessed_during");
      const mgmt = (parts.manage ?? []).map((m) => link("management", m, "recommended_during"));
      link("recovery_expectation", parts.expect, "expected_after");
      link("follow_up", parts.follow, "follow_up_from");
      link("reassessment", parts.reassess, "follow_up_from");
      if (obsId) relate(c.id, enc.id, obsId, "discusses");
      return { enc, mgmt };
    };
    const checkin = (at: number, content: Record<string, unknown>, mgmtId?: string, original?: string) => {
      const e = add({ kind: "checkin", sourceType: "patient_observation", content: { managementHelped: "unsure", followedInstructions: "unsure", newObservations: null, note: null, remember: null, size: null, interpreted: null, ...content }, originalText: original ?? null }, at);
      if (mgmtId) relate(c.id, e.id, mgmtId, "follows");
      return e;
    };

    if (key === "A") {
      const o = add({ kind: "observation", sourceType: "patient_observation", content: { what: "Egg-shaped lump under the left arm", region: "underarm", side: "left", noticedWhen: "About six months ago", activity: "doing push-ups", changing: "unsure", pain: "none", dailyImpact: "none", soughtCare: "no", size: null, notes: null }, originalText: "Found an egg-shaped lump under my left arm while doing push-ups. Doesn't hurt. I think I pulled a muscle." }, 180);
      const a = add({ kind: "assumption", sourceType: "patient_observation", content: { text: "Pulled muscle" } }, 180);
      relate(c.id, a.id, o.id, "interprets");
      const v1 = visit(165, "Physical therapist", "Sports walk-in clinic", "no", { assess: "Possibly a muscle strain", manage: ["Ice the area"] }, "patient_recollection", o.id);
      const v2 = visit(120, "Physical therapist", "Sports walk-in clinic", "no", { assess: "Possibly a muscle strain", manage: ["Continue icing"] }, "patient_recollection", o.id);
      checkin(140, { status: "unchanged", followedInstructions: "yes", managementHelped: "no", note: "About the same. Still icing." }, v1.mgmt[0]?.id);
      checkin(60, { status: "worsening", followedInstructions: "yes", managementHelped: "no", note: "It's bigger than before even though I've kept icing it." }, v2.mgmt[0]?.id);
      void v2;
    }
    if (key === "B") {
      const o = add({ kind: "observation", sourceType: "patient_observation", content: { what: "Sharp pain in the right calf", region: "leg", side: "right", noticedWhen: "During a run three weeks ago", activity: "running uphill", changing: "unsure", pain: "moderate", dailyImpact: "some", soughtCare: "yes", size: null, notes: null } }, 21);
      add({ kind: "assumption", sourceType: "patient_observation", content: { text: "Calf strain from running" } }, 21);
      const v = visit(19, "Physical therapist", "Community clinic", "yes", { assess: "Calf muscle strain (grade 1)", manage: ["Relative rest from running", "Gentle calf stretches twice daily"], expect: "Should improve over 2 to 3 weeks", follow: "Return in 2 weeks", reassess: "If the calf becomes hot, red or very swollen, seek care promptly" }, "clinical_document", o.id);
      checkin(12, { status: "improving", followedInstructions: "yes", managementHelped: "yes", note: "Walking is easier now." }, v.mgmt[0]?.id);
      checkin(5, { status: "improving", followedInstructions: "yes", managementHelped: "yes", note: "Much better, short easy jog felt fine." }, v.mgmt[0]?.id);
    }
    if (key === "C") {
      add({ kind: "observation", sourceType: "patient_observation", content: { what: "Tired most days, even after a full night's sleep", region: null, side: null, noticedWhen: "For about two months", activity: null, changing: "same", pain: "none", dailyImpact: "some", soughtCare: "no", size: null, notes: "Napping after lectures; harder to concentrate." } }, 30);
      add({ kind: "assumption", sourceType: "patient_observation", content: { text: "Just a busy exam schedule" } }, 30);
      add({ kind: "context", sourceType: "patient_observation", content: { text: "Exams and a part-time job this term" } }, 30);
      checkin(10, { status: "unchanged", note: "Exams finished last week but still exhausted." });
    }
    if (key === "D") {
      const o = add({ kind: "observation", sourceType: "patient_observation", content: { what: "Aching and swelling in the left knee", region: "knee", side: "left", noticedWhen: "About two months ago", activity: "after a hike", changing: "same", pain: "moderate", dailyImpact: "some", soughtCare: "yes", size: null, notes: null } }, 60);
      visit(55, "Urgent care clinician", "Urgent care", "no", { assess: "Possibly a knee sprain", manage: ["Rest and ibuprofen as needed"] }, "patient_recollection", o.id);
      visit(40, "Physical therapist", "Physio clinic", "unknown", { manage: ["Quadriceps strengthening exercises"], expect: "Should feel better in about 6 weeks" }, "patient_recollection", o.id);
      visit(10, "Orthopaedic specialist", "Hospital outpatient clinic", "yes", { assess: "Meniscus irritation suspected; imaging requested", follow: "Follow-up after imaging" }, "clinical_document", o.id);
      checkin(20, { status: "unchanged", followedInstructions: "partly", managementHelped: "partly" });
    }
    if (key === "E") {
      const o = add({ kind: "observation", sourceType: "patient_observation", content: { what: "Pain lifting the right arm overhead", region: "shoulder", side: "right", noticedWhen: "Three weeks ago", activity: "lifting boxes", changing: "unsure", pain: "mild", dailyImpact: "some", soughtCare: "yes", size: null, notes: null } }, 21);
      visit(18, "Primary care doctor", null, "no", { manage: ["Shoulder exercises from a handout"] }, "patient_recollection", o.id);
      add({ kind: "note", sourceType: "patient_observation", content: { text: "I can't remember whether I'm supposed to go back, or when." } }, 18);
      checkin(7, { status: "uncertain", followedInstructions: "yes", managementHelped: "unsure", note: "Not sure if it's better." });
    }
    if (key === "F") {
      const o = add({ kind: "observation", sourceType: "patient_observation", content: { what: "Swollen right ankle after a fall", region: "ankle-foot", side: "right", noticedWhen: "Ten days ago", activity: "stepping off a kerb", changing: "unsure", pain: "moderate", dailyImpact: "some", soughtCare: "yes", size: null, notes: null } }, 10);
      const v = visit(9, "Urgent care clinician", "Urgent care", "yes", { assess: "Ankle sprain", manage: ["Rest, elevate and compress"], expect: "Should improve within 2 weeks", reassess: "Come back if you can't put weight on it" }, "clinical_document", o.id);
      checkin(3, { status: "improving", followedInstructions: "yes", managementHelped: "partly", note: "Pain is better but the swelling is bigger around the outside of the foot." }, v.mgmt[0]?.id, "Pain is better but the swelling is bigger around the outside of the foot.");
    }
    // Every scenario gets one upcoming user-selected check-in.
    const s = addSchedule(profileId, c.id, { dueAt: new Date(now.getTime() + 3 * day).toISOString(), basis: "user_selected", label: `Check in on ${meta.title.toLowerCase()}`, createdAt: ago(1) });
    void completeSchedule; void s;
    return c;
  });
}
