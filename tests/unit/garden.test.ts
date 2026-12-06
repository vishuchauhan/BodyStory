import { describe, expect, it } from "vitest";
import { stageFor, variantFor, GARDEN_NOTE } from "@/lib/engine/garden";

describe("Health Garden growth", () => {
  it("grows only with saved events, in four stages", () => {
    expect(stageFor(1, { hasEncounter: false, hasCheckin: false, resolved: false })).toBe(1);
    expect(stageFor(2, { hasEncounter: false, hasCheckin: false, resolved: false })).toBe(2);
    expect(stageFor(3, { hasEncounter: true, hasCheckin: true, resolved: false })).toBe(3);
    expect(stageFor(7, { hasEncounter: true, hasCheckin: true, resolved: false })).toBe(4);
  });
  it("never shrinks below a sprout (plants never die)", () => {
    expect(stageFor(0, { hasEncounter: false, hasCheckin: false, resolved: false })).toBe(1);
  });
  it("uses a leafy plant for lump stories and a fern for knee/joint stories", () => {
    expect(variantFor("lump-swelling")).toBe("leafy");
    expect(variantFor("joint")).toBe("fern");
  });
  it("says growth is documentation, not recovery", () => {
    expect(GARDEN_NOTE).toMatch(/not how well your body is recovering/);
  });
});
