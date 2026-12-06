import { describe, expect, it } from "vitest";
import { createUserWithSession, sessionFromToken } from "@/lib/server/session";
import * as repo from "@/lib/server/repo";
import { seedScenario, SCENARIOS, type ScenarioKey } from "@/lib/server/seed";
import { analyze } from "@/lib/engine/gaps";
import { db } from "@/lib/server/db";

describe("evidence ledger + isolation (in-memory SQLite)", () => {
  it("isolates users and profiles", () => {
    const u1 = createUserWithSession("Alex", ["store-health-info"]);
    const u2 = createUserWithSession("Sam", ["store-health-info"]);
    const c = repo.createConcern(u1.profileId, { title: "Knee", region: "knee", template: "joint" });
    expect(() => repo.getConcern(u2.profileId, c.id)).toThrow(/not found/);
    expect(() => repo.addEvidence(u2.profileId, c.id, { kind: "note", sourceType: "patient_observation", content: { text: "x" } })).toThrow();
    // a forged profile cookie cannot select another user's profile
    const s = sessionFromToken(u2.token, u1.profileId)!;
    expect(s.profile.id).toBe(u2.profileId);
    // family profile under the same user is still separate
    const child = repo.addProfile(u1.userId, "Kid", "child", "parent/guardian");
    expect(repo.listConcerns(child)).toHaveLength(0);
    expect(() => repo.getConcern(child, c.id)).toThrow();
  });

  it("never stores a recollection as document-supported, keeps revisions", () => {
    const u = createUserWithSession("Kai", ["store-health-info"]);
    const c = repo.createConcern(u.profileId, { title: "Shoulder", region: "shoulder", template: "injury" });
    const e = repo.addEvidence(u.profileId, c.id, { kind: "assessment", sourceType: "patient_recollection", verification: "document_supported", content: { text: "Strain" } });
    expect(e.verification).toBe("patient_reported");
    const r = repo.reviseEvidence(u.profileId, e.id, { content: { text: "Possibly a strain" } }, "Corrected wording");
    expect(r.content.text).toBe("Possibly a strain");
    expect(r.revisions).toBe(1);
    expect(repo.listRevisions(u.profileId, e.id)[0].reason).toBe("Corrected wording");
  });

  it("seeds every synthetic scenario and analyses it", () => {
    const u = createUserWithSession("Demo", ["store-health-info"]);
    for (const k of Object.keys(SCENARIOS) as ScenarioKey[]) {
      const c = seedScenario(u.profileId, k);
      const b = repo.getBundle(u.profileId, c.id);
      expect(b.concern.synthetic).toBe(true);
      const a = analyze(b);
      if (k === "A") expect(a.safety.map((s) => s.id)).toContain("growing-lump");
      if (k === "B") expect(a.safety).toHaveLength(0);
      if (k === "E") expect(a.information.some((g) => g.field === "follow_up")).toBe(true);
      if (k === "F") expect(a.recovery.conflicts.length).toBe(1);
    }
  });

  it("deleting a user removes all their data", () => {
    const u = createUserWithSession("Del", ["store-health-info"]);
    const c = repo.createConcern(u.profileId, { title: "X", region: null, template: "general" });
    repo.addEvidence(u.profileId, c.id, { kind: "note", sourceType: "patient_observation", content: { text: "y" } });
    repo.deleteUser(u.userId);
    expect(db().prepare("SELECT COUNT(*) AS n FROM evidence WHERE profile_id = ?").get(u.profileId)).toEqual({ n: 0 });
    expect(sessionFromToken(u.token)).toBeNull();
  });
});
