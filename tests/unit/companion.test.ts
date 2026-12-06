import { describe, expect, it } from "vitest";
import { runTurn, type TurnResult } from "@/lib/companion/turn";
import { emptyDraft, type Draft } from "@/lib/companion/types";
import { classifyIntent, type StoryContext } from "@/lib/companion/engine";

const now = new Date("2026-12-05T12:00:00Z");
function talk(lines: string[], story: StoryContext | null = null) {
  let draft: Draft = emptyDraft();
  let last: TurnResult | null = null;
  const asked: string[] = [];
  for (const text of lines) {
    const pending = last?.questions[0];
    last = runTurn(draft, { text, answering: pending ? { questionId: pending.id, value: text, via: "said" } : null }, story, { now, signedIn: true, pendingSection: pending?.section ?? null });
    draft = last.draft;
    if (last.questions[0]) asked.push(last.questions[0].id);
  }
  return { r: last!, asked };
}

describe("Companion — Example A (underarm lump)", () => {
  const { r, asked } = talk(["I have a lump under my armpit.", "Last week while doing push-ups.", "It's getting bigger.", "No. I think I pulled a muscle."]);
  it("asks when, then change, then pain — never repeating", () => {
    expect(asked.slice(0, 3)).toEqual(["when", "changing", "pain"]);
    expect(new Set(asked).size).toBe(asked.length);
  });
  it("extracts every field into the right place", () => {
    const o = r.draft.obs;
    expect(r.draft.region).toBe("underarm");
    expect(o.what.value).toMatch(/lump/i);
    expect(o.noticedWhen.value).toMatch(/last week/i);
    expect(o.activity.value).toMatch(/push-ups/);
    expect(o.changing.value).toBe("growing");
    expect(o.pain.value).toBe("none");
    expect(o.assumption.value).toMatch(/pulled a muscle/);
  });
  it("shows prompt evaluation guidance as soon as growth is reported", () => {
    const mid = talk(["I have a lump under my armpit.", "Last week while doing push-ups.", "It's getting bigger."]).r;
    expect(mid.safety[0].id).toBe("growing-lump");
    expect(mid.actions.some((a) => a.type === "find_care")).toBe(true);
  });
  it("teaches that timing isn't cause and that painless can matter", () => {
    expect(r.draft.shownEdu).toEqual(expect.arrayContaining(["underarm-tissues", "timing-not-cause", "painless-can-matter"]));
  });
  it("one rich sentence fills everything and skips those questions", () => {
    const one = talk(["I was doing push-ups last week and noticed a lump under my arm. It doesn't hurt, so I think I pulled a muscle."]);
    expect(one.r.draft.obs.pain.value).toBe("none");
    expect(one.r.draft.obs.activity.value).toMatch(/push-ups/);
    expect(one.r.questions[0].id).toBe("changing");
  });
});

describe("Companion — other concerns", () => {
  it("blood in urine: clarifies first and gives guidance immediately", () => {
    const { r } = talk(["I noticed blood when I went to the bathroom."]);
    expect(r.questions[0].id).toBe("clarify");
    // Before clarifying, guidance doesn't assume urine — but the urgency is the same.
    expect(r.safety[0].id).toBe("bathroom-blood");
    expect(r.safety[0].care).toBe("prompt");
    expect(r.safety[0].body).not.toMatch(/blood in your urine/);
    const r2 = runTurn(r.draft, { answering: { questionId: "clarify", value: "in my urine", via: "chip" } }, null, { now, signedIn: true });
    expect(r2.safety[0].id).toBe("urinary-blood");
    const r3 = runTurn(r.draft, { answering: { questionId: "clarify", value: "in my stool", via: "chip" } }, null, { now, signedIn: true });
    expect(r3.safety[0].id).toBe("stool-blood");
  });
  it("knee: different, condition-specific questions and no alarms", () => {
    const { r, asked } = talk(["My knee has been hurting since I twisted it playing tennis on Saturday."]);
    expect(asked[0]).not.toBe("clarify");
    expect(r.safety).toEqual([]);
    expect(["swelling", "when", "movement", "activity"]).toContain(r.questions[0].id);
  });
  it("encounter capture asks only what's missing", () => {
    const story: StoryContext = { concernId: "c1", title: "Underarm swelling", region: "underarm", template: "lump-swelling", hasManagement: false, hasEncounter: false, text: "lump under my arm", memory: [] };
    const { r } = talk(["I went to a sports walk-in clinic yesterday. The physical therapist told me to ice the lump."], story);
    expect(r.intent).toBe("encounter");
    expect(r.draft.enc.providerRole.value).toMatch(/physical therapist/i);
    expect(r.draft.enc.management.value).toMatch(/ice/i);
    expect(r.draft.enc.date.value).toBeTruthy();
    expect(r.questions[0].id).toBe("enc-clinic");
    expect(r.actions.some((a) => a.type === "save_encounter")).toBe(true);
  });
  it("a different body part while a story is open suggests a separate story", () => {
    const story: StoryContext = { concernId: "c1", title: "Underarm swelling", region: "underarm", template: "lump-swelling", hasManagement: true, hasEncounter: true, text: "", memory: [] };
    const { r } = talk(["My knee has also started hurting."], story);
    expect(r.newStoryHint).toMatch(/separate concern/);
  });
  it("contradictions are kept, not overwritten", () => {
    const { r } = talk(["I found a lump on my neck. It doesn't hurt.", "Actually it hurts a lot."]);
    expect(r.draft.obs.pain.value).toBe("none");
    expect(r.draft.conflicts.some((c) => c.field === "pain")).toBe(true);
  });
  it("worst-ever headache shows emergency guidance on the first message", () => {
    const { r } = talk(["I suddenly got the worst headache of my life an hour ago."]);
    expect(r.safety[0].care).toBe("emergency");
  });

  it("a visit to a named clinic is recognised as an encounter", () => {
    const story = { concernId: "c1", title: "Lump", region: "underarm", template: "lump-swelling", hasManagement: false, hasEncounter: false, text: "", memory: [] } as StoryContext;
    expect(classifyIntent("I went to Lakeside Sports Clinic yesterday and the physiotherapist said to rest it", { story, current: null, pending: null })).toBe("encounter");
    expect(classifyIntent("Dr Patel told me to come back in two weeks", { story, current: null, pending: null })).toBe("encounter");
  });
});
