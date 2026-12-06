import { describe, expect, it } from "vitest";
import { createUserWithSession, hashToken } from "@/lib/server/session";
import { seedScenario } from "@/lib/server/seed";
import { getBundle } from "@/lib/server/repo";
import { buildHealthStory, storyToText } from "@/lib/engine/summary";
import { lookupShare } from "@/lib/server/shares";
import { db, id } from "@/lib/server/db";

function share(profileId: string, concernId: string, token: string, expiresAt: string) {
  const snap = buildHealthStory(getBundle(profileId, concernId));
  db().prepare(`INSERT INTO share_links (id, concern_id, profile_id, token_hash, created_at, expires_at, snapshot) VALUES (?,?,?,?,?,?,?)`)
    .run(id(), concernId, profileId, hashToken(token), new Date().toISOString(), expiresAt, JSON.stringify(snap));
}

describe("share links", () => {
  const u = createUserWithSession("Ana", ["store-health-info"]);
  const c = seedScenario(u.profileId, "A");
  const token = "tok_" + "a".repeat(30);

  it("serves a snapshot until expiry, then never again", () => {
    share(u.profileId, c.id, token, new Date(Date.now() + 3600e3).toISOString());
    const ok = lookupShare(token);
    expect(ok.state).toBe("ok");
    expect(lookupShare(token, new Date(Date.now() + 2 * 3600e3)).state).toBe("expired");
  });

  it("stores only a hash of the token and honours revocation", () => {
    const row = db().prepare(`SELECT token_hash, view_count FROM share_links WHERE token_hash = ?`).get(hashToken(token)) as { token_hash: string; view_count: number };
    expect(row.token_hash).not.toContain(token);
    expect(row.view_count).toBe(1);
    db().prepare(`UPDATE share_links SET revoked_at = ? WHERE token_hash = ?`).run(new Date().toISOString(), hashToken(token));
    expect(lookupShare(token).state).toBe("revoked");
  });

  it("rejects malformed and unknown tokens", () => {
    expect(lookupShare("../../etc").state).toBe("missing");
    expect(lookupShare("b".repeat(32)).state).toBe("missing");
  });

  it("summary marks synthetic data, sources and unavailable information", () => {
    const text = storyToText(buildHealthStory(getBundle(u.profileId, c.id)));
    expect(text).toContain("SYNTHETIC DEMONSTRATION DATA");
    expect(text).toContain("[Patient recollection]");
    expect(text).toContain("Not available");
    expect(text).not.toMatch(/diagnos(is|ed) (is|was|with)/i);
  });
});
