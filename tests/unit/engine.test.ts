import { describe, expect, it } from "vitest";
import { analyze } from "@/lib/engine/gaps";
import { buildHealthStory, storyToText } from "@/lib/engine/summary";
import { changeSignals, hasRedFlag, parseDurationDays } from "@/lib/engine/text";
import * as rules from "@/lib/ai/rules";
import { ground } from "@/lib/ai/service";
import { bundle, obs } from "./helpers";

const NOW = new Date("2026-06-01T12:00:00Z");

function markLike() {
  const { b, add, rel } = bundle("lump-swelling");
  const o = add("observation", obs(), "2026-01-01T10:00:00Z", "patient_observation");
  add("assumption", { text: "Pulled muscle" }, "2026-01-01T10:00:00Z");
  const enc = add("encounter", { date: "2026-01-10", providerType: "Physical therapist", setting: null, reason: null, notesAvailable: "no" }, "2026-01-10T10:00:00Z", "patient_recollection");
  const a = add("assessment", { text: "Possibly a muscle injury" }, "2026-01-10T10:00:00Z", "patient_recollection");
  const m = add("management", { text: "Ice the area" }, "2026-01-10T10:00:00Z", "patient_recollection");
  rel(a, enc, "assessed_during");
  rel(m, enc, "recommended_during");
  rel(enc, o, "discusses");
  return { b, add, rel, m };
}

describe("text signals", () => {
  it("detects worsening and handles negation", () => {
    expect(changeSignals("It's bigger than before")).toContain("worsening");
    expect(changeSignals("It is not bigger")).not.toContain("worsening");
    expect(changeSignals("Pain is better but the swelling is bigger")).toEqual(expect.arrayContaining(["improving", "worsening"]));
  });
  it("parses only concrete durations", () => {
    expect(parseDurationDays("should improve in 2 weeks")).toBe(14);
    expect(parseDurationDays("within ten days")).toBe(10);
    expect(parseDurationDays("in a few weeks")).toBeNull();
  });
  it("flags emergency phrases", () => {
    expect(hasRedFlag("I have chest pain")).toBe(true);
    expect(hasRedFlag("no chest pain")).toBe(false);
  });
});

describe("rule-based observation capture (Service 1)", () => {
  it("separates observation from assumption", () => {
    const d = rules.parseObservation("I found an egg-shaped lump under my left arm while doing push-ups. It doesn't hurt. I think I pulled a muscle.");
    expect(d.region).toBe("underarm");
    expect(d.side).toBe("left");
    expect(d.pain).toBe("none");
    expect(d.what.value?.toLowerCase()).toContain("lump");
    expect(d.activity.value).toMatch(/push-ups/);
    expect(d.assumption.value?.toLowerCase()).toContain("pulled a muscle");
  });
});

describe("encounter extraction (Service 2)", () => {
  it("extracts the PT visit and leaves missing fields empty", () => {
    const d = rules.extractEncounter("Saw the physical therapist today. The physical therapist said it might be a muscle injury and told me to ice the area.", { isDocument: false, now: NOW });
    expect(d.providerType.value).toBe("Physical therapist");
    expect(d.assessment.value).toMatch(/^Possibly a muscle injury/);
    expect(d.management.map((m) => m.value)).toEqual(["Ice the area"]);
    expect(d.date.value).toBe("2026-06-01");
    expect(d.recoveryExpectation.value).toBeNull();
    expect(d.followUp.value).toBeNull();
    expect(d.reassessment.value).toBeNull();
  });
  it("reads labelled document fields", () => {
    const doc = "Visit summary 2026-03-02\nProvider: Dr. Lee\nAssessment: Ankle sprain\nPlan: Rest, elevate, compress\nExpected recovery: improve within 2 weeks\nFollow-up: return in 10 days\nReturn if: unable to bear weight";
    const d = rules.extractEncounter(doc, { isDocument: true, now: NOW });
    expect(d.assessment.value).toBe("Ankle sprain");
    expect(d.management[0].value).toMatch(/Rest, elevate/);
    expect(d.recoveryExpectation.value).toMatch(/2 weeks/);
    expect(d.followUp.value).toMatch(/10 days/);
    expect(d.reassessment.value).toMatch(/bear weight/);
    expect(d.date.value).toBe("2026-03-02");
  });
  it("records what the person can't remember", () => {
    const d = rules.extractEncounter("The doctor gave me shoulder exercises. I don't remember when I'm supposed to go back.", { isDocument: false, now: NOW });
    expect(d.followUp.value).toBeNull();
    expect(d.uncertainties.length).toBe(1);
  });
});

describe("grounding check (unsupported AI claims)", () => {
  it("drops values whose quote is not in the source", () => {
    const { data, ungrounded } = ground({ assessment: { value: "Lymphoma", quote: "it is lymphoma" }, management: [{ value: "Ice", quote: "ice the area" }, { value: "Antibiotics", quote: "take antibiotics" }] }, "She told me to ice the area.");
    expect(data.assessment.value).toBeNull();
    expect(data.management).toEqual([{ value: "Ice", quote: "ice the area" }]);
    expect(ungrounded).toEqual(["assessment", "management[1]"]);
  });
});

describe("Three-Gap Engine", () => {
  it("Mark-like scenario: understanding, information and recovery gaps + safety", () => {
    const { b, add, rel, m } = markLike();
    const c = add("checkin", { status: "worsening", followedInstructions: "yes", managementHelped: "no", note: "It's bigger even though I'm icing" }, "2026-03-01T10:00:00Z");
    rel(c, m, "follows");
    const a = analyze(b, NOW);
    // Understanding gap: assumption not confirmed by documents
    expect(a.understanding).toHaveLength(1);
    expect(a.understanding[0].established.every((e) => e.source !== "document")).toBe(true);
    expect(a.understanding[0].educationIds).toEqual(expect.arrayContaining(["timing-not-cause", "painless-can-matter"]));
    // Information gap: expected recovery, follow-up, notes missing — but never guessed
    const fields = a.information.map((g) => g.field);
    expect(fields).toEqual(expect.arrayContaining(["recovery_expectation", "follow_up", "reassessment", "notes"]));
    expect(a.information.find((g) => g.field === "recovery_expectation")?.question).toMatch(/What improvement should I expect/);
    // Recovery gap
    expect(a.recovery.latest).toBe("worsening");
    expect(a.recovery.expectation).toBeNull();
    expect(a.recovery.comparison).toMatch(/can't be made/);
    expect(a.recovery.adherenceNote).toMatch(/ice the area/);
    // Safety: painless but worsening lump
    expect(a.safety.map((s) => s.id)).toContain("growing-lump");
    expect(a.availability.label).toMatch(/not a measure/);
  });

  it("ordinary recovery: no alarming guidance", () => {
    const { b, add, rel } = bundle("injury");
    const o = add("observation", obs({ what: "Calf pain", region: "leg", pain: "moderate", activity: "running" }), "2026-05-01T10:00:00Z");
    const enc = add("encounter", { date: "2026-05-02", providerType: "Physical therapist", notesAvailable: "yes" }, "2026-05-02T10:00:00Z", "clinical_document");
    const m = add("management", { text: "Relative rest" }, "2026-05-02T10:00:00Z", "clinical_document");
    const ex = add("recovery_expectation", { text: "Should improve over 3 weeks" }, "2026-05-02T10:00:00Z", "clinical_document");
    rel(m, enc, "recommended_during"); rel(ex, enc, "expected_after"); rel(enc, o, "discusses");
    add("checkin", { status: "improving", note: "Walking is easier" }, "2026-05-15T10:00:00Z");
    const a = analyze(b, NOW);
    expect(a.safety).toHaveLength(0);
    expect(a.recovery.latest).toBe("improving");
    expect(a.headline).toMatch(/improvement/);
    expect(a.recovery.comparison).toMatch(/consistent with what was expected/);
  });

  it("contradictory answers are preserved and flagged", () => {
    const { b, add } = bundle("injury");
    add("observation", obs({ what: "Swollen ankle", region: "ankle-foot" }), "2026-05-01T10:00:00Z");
    add("checkin", { status: "improving", note: "Pain is better but the swelling is bigger" }, "2026-05-20T10:00:00Z");
    const a = analyze(b, NOW);
    expect(a.recovery.conflicts).toHaveLength(1);
    expect(a.recovery.conflicts[0].freeText).toMatch(/swelling is bigger/);
    expect(a.information.some((g) => g.field === "conflict")).toBe(true);
    expect(a.safety.map((s) => s.id)).toContain("worsening-general");
  });

  it("incomplete records across multiple visits are flagged without inventing contents", () => {
    const { b, add, rel } = bundle("joint");
    add("observation", obs({ what: "Knee ache", region: "knee" }), "2026-01-01T10:00:00Z");
    const e1 = add("encounter", { date: "2026-01-05", providerType: "Urgent care", notesAvailable: "no" }, "2026-01-05T10:00:00Z", "patient_recollection");
    const a1 = add("assessment", { text: "Possibly a sprain" }, "2026-01-05T10:00:00Z", "patient_recollection");
    rel(a1, e1, "assessed_during");
    const e2 = add("encounter", { date: "2026-02-05", providerType: "Orthopaedic specialist", notesAvailable: "yes" }, "2026-02-05T10:00:00Z", "clinical_document");
    const a2 = add("assessment", { text: "Meniscus irritation suspected" }, "2026-02-05T10:00:00Z", "clinical_document");
    rel(a2, e2, "assessed_during");
    const a = analyze(b, NOW);
    expect(a.information.some((g) => g.field === "records")).toBe(true);
    expect(a.information.some((g) => g.id === "assessment-differs")).toBe(true);
  });

  it("uses expected recovery when documented and the window has passed", () => {
    const { b, add, rel } = bundle("injury");
    add("observation", obs({ what: "Sprain", region: "ankle-foot" }), "2026-04-01T10:00:00Z");
    const enc = add("encounter", { date: "2026-04-02", providerType: "Doctor", notesAvailable: "yes" }, "2026-04-02T10:00:00Z", "clinical_document");
    const ex = add("recovery_expectation", { text: "Should improve within 2 weeks" }, "2026-04-02T10:00:00Z", "clinical_document");
    rel(ex, enc, "expected_after");
    add("checkin", { status: "unchanged" }, "2026-05-01T10:00:00Z");
    const a = analyze(b, NOW);
    expect(a.recovery.expectation?.days).toBe(14);
    expect(a.recovery.comparison).toMatch(/passed/);
  });
});

describe("60-Second Health Story (Service 6)", () => {
  it("only contains recorded information, marks sources and missing info", () => {
    const { b, add, rel, m } = markLike();
    const c = add("checkin", { status: "worsening", followedInstructions: "yes", note: "Bigger" }, "2026-03-01T10:00:00Z");
    rel(c, m, "follows");
    const h = buildHealthStory(b, { name: "Test Person" }, NOW);
    const text = storyToText(h);
    expect(text).toMatch(/SYNTHETIC/);
    expect(text).toMatch(/Ice the area \[Patient recollection\]/);
    expect(text).toMatch(/Expected recovery: Not available/);
    expect(text).toMatch(/My own interpretation at the time \(not a diagnosis\): Pulled muscle/);
    expect(h.encounters[0].notesAvailable).toBe("no");
    expect(text).not.toMatch(/lymphoma|cancer/i);
  });
  it("leaves out the sections the patient excluded, everywhere", () => {
    const { b } = markLike();
    const h = buildHealthStory(b, { exclude: ["encounters", "original"] }, NOW);
    expect(h.encounters).toEqual([]);
    expect(h.original).toEqual([]);
    expect(h.excluded).toEqual(expect.arrayContaining(["encounters", "original"]));
    const text = storyToText(h);
    expect(text).not.toMatch(/Ice the area/);
    expect(text).not.toMatch(/WHAT I ORIGINALLY NOTICED/);
    expect(text).not.toMatch(/PREVIOUS HEALTHCARE VISITS/);
  });
});
