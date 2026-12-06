import "server-only";
import { db } from "./db";
import { hashToken } from "./session";
import type { HealthStory } from "../engine/summary";

export type ShareLookup =
  | { state: "ok"; story: HealthStory; expiresAt: string }
  | { state: "expired" | "revoked" | "missing" };

/** Resolves a share token. Only the hash is stored; expired and revoked links never return content. */
export function lookupShare(token: string, now = new Date()): ShareLookup {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return { state: "missing" };
  const row = db().prepare(`SELECT id, expires_at, revoked_at, snapshot FROM share_links WHERE token_hash = ?`).get(hashToken(token)) as
    | { id: string; expires_at: string; revoked_at: string | null; snapshot: string } | undefined;
  if (!row) return { state: "missing" };
  if (row.revoked_at) return { state: "revoked" };
  if (new Date(row.expires_at) <= now) return { state: "expired" };
  db().prepare(`UPDATE share_links SET view_count = view_count + 1 WHERE id = ?`).run(row.id);
  return { state: "ok", story: JSON.parse(row.snapshot) as HealthStory, expiresAt: row.expires_at };
}
