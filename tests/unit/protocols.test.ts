import { describe, expect, it } from "vitest";
import { assessSafety } from "@/lib/engine/protocols";
import { inferTemplate } from "@/lib/engine/template";

const ids = (f: Parameters<typeof assessSafety>[0]) => assessSafety(f).map((g) => g.id);

describe("deterministic care protocols", () => {
  it("blood in urine → prompt evaluation immediately, even once and painless", () => {
    expect(inferTemplate("I noticed blood when I went to the bathroom", null)).toBe("urinary");
    expect(ids({ template: "urinary", text: "I noticed blood in my urine once, it didn't hurt" })).toContain("urinary-blood");
  });
  it("emergency guidance comes first", () => {
    const r = assessSafety({ template: "urinary", text: "blood in my pee and now I can't pee at all" });
    expect(r[0].care).toBe("emergency");
    expect(ids({ template: "headache", text: "the worst headache of my life came on suddenly" })).toContain("headache-emergency");
  });
  it("growing lump → prompt evaluation; negated phrases don't trigger", () => {
    expect(ids({ template: "lump-swelling", text: "lump under my arm getting bigger", growing: true })).toContain("growing-lump");
    expect(ids({ template: "lump-swelling", text: "I have no night sweats or fevers" })).not.toContain("lump-systemic");
    expect(ids({ template: "lump-swelling", text: "lump", noticedWhen: "three weeks ago" })).toContain("persistent-lump");
  });
  it("ordinary improving knee injury raises no alarms", () => {
    expect(ids({ template: "joint", text: "twisted my knee playing tennis, walking is easier now", improving: true, hasEncounter: true })).toEqual([]);
  });
  it("worsening after care points back to the existing clinician", () => {
    expect(assessSafety({ template: "injury", text: "it's worse", worsening: true, hasEncounter: true })[0].care).toBe("follow-up");
  });
});
