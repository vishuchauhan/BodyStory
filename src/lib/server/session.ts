import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { db, id, tx } from "./db";

export const SESSION_COOKIE = "bs_session";
export const PROFILE_COOKIE = "bs_profile";
const SESSION_DAYS = 180;
export const CONSENT_VERSION = "2026-12-prototype-v1";

export interface SessionUser { id: string; displayName: string }
export interface Profile { id: string; userId: string; name: string; relationship: string; authority: string | null; createdAt: string }
export interface Session { user: SessionUser; profile: Profile; profiles: Profile[] }

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

type Row = Record<string, unknown>;
const toProfile = (r: Row): Profile => ({
  id: r.id as string, userId: r.user_id as string, name: r.name as string,
  relationship: r.relationship as string, authority: (r.authority as string) ?? null, createdAt: r.created_at as string,
});

export function sessionFromToken(token: string | undefined, profileId?: string): Session | null {
  if (!token) return null;
  const row = db()
    .prepare(`SELECT u.id, u.display_name, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`)
    .get(hashToken(token)) as Row | undefined;
  if (!row || new Date(row.expires_at as string).getTime() < Date.now()) return null;
  const profiles = (db().prepare(`SELECT * FROM profiles WHERE user_id = ? ORDER BY created_at`).all(row.id as string) as Row[]).map(toProfile);
  if (!profiles.length) return null;
  // Only a profile owned by this user can ever be active: prevents cross-profile access via a forged cookie.
  const profile = profiles.find((p) => p.id === profileId) ?? profiles[0];
  return { user: { id: row.id as string, displayName: row.display_name as string }, profile, profiles };
}

export async function getSession(): Promise<Session | null> {
  const c = await cookies();
  return sessionFromToken(c.get(SESSION_COOKIE)?.value, c.get(PROFILE_COOKIE)?.value);
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) throw new HttpError(401, "Create your private space first.");
  return s;
}

export function createUserWithSession(displayName: string, consents: string[]) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date().toISOString();
  const userId = id();
  const profileId = id();
  tx(() => {
    db().prepare(`INSERT INTO users (id, display_name, created_at) VALUES (?, ?, ?)`).run(userId, displayName, now);
    db().prepare(`INSERT INTO profiles (id, user_id, name, relationship, authority, created_at) VALUES (?, ?, ?, 'self', NULL, ?)`).run(profileId, userId, displayName, now);
    for (const kind of consents) {
      db().prepare(`INSERT INTO consents (id, user_id, kind, version, granted_at) VALUES (?, ?, ?, ?, ?)`).run(id(), userId, kind, CONSENT_VERSION, now);
    }
    const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
    db().prepare(`INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`).run(hashToken(token), userId, now, expires);
  });
  return { token, userId, profileId };
}

export async function setSessionCookies(token: string, profileId?: string) {
  const c = await cookies();
  const opts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400 };
  c.set(SESSION_COOKIE, token, opts);
  if (profileId) c.set(PROFILE_COOKIE, profileId, opts);
}

export async function clearSessionCookies() {
  const c = await cookies();
  const t = c.get(SESSION_COOKIE)?.value;
  if (t) db().prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(t));
  c.delete(SESSION_COOKIE);
  c.delete(PROFILE_COOKIE);
}

// ---- Clock (with development-only time travel) ----
export function timeOffset(userId: string): number {
  const r = db().prepare(`SELECT value FROM settings WHERE user_id = ? AND key = 'time_offset_ms'`).get(userId) as Row | undefined;
  return r ? Number(r.value) : 0;
}
export function nowFor(userId: string): Date {
  return new Date(Date.now() + timeOffset(userId));
}
export function setTimeOffset(userId: string, ms: number) {
  db().prepare(`INSERT INTO settings (user_id, key, value) VALUES (?, 'time_offset_ms', ?) ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value`).run(userId, String(ms));
}

export const devToolsEnabled = () =>
  process.env.BODYSTORY_DEV_TOOLS === "1" || (process.env.NODE_ENV !== "production" && process.env.BODYSTORY_DEV_TOOLS !== "0");
