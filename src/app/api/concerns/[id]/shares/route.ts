import { z } from "zod";
import { randomBytes } from "node:crypto";
import { body, route } from "@/lib/server/http";
import { db, id as newId } from "@/lib/server/db";
import { getBundle } from "@/lib/server/repo";
import { hashToken, nowFor } from "@/lib/server/session";
import { buildHealthStory, SUMMARY_SECTIONS } from "@/lib/engine/summary";

const Input = z.object({
  hours: z.union([z.literal(1), z.literal(24), z.literal(72), z.literal(168)]),
  name: z.string().max(80).nullable().default(null),
  birthYear: z.string().max(4).nullable().default(null),
  includeQuestions: z.boolean().default(true),
  exclude: z.array(z.enum(SUMMARY_SECTIONS)).max(7).default([]),
  consent: z.literal(true),
});

export const POST = route<{ id: string }>(async (req, s, { id }) => {
  const input = await body(req, Input);
  const b = getBundle(s.profile.id, id);
  // A snapshot of exactly what the patient chose to share, at this moment.
  const snapshot = buildHealthStory(b, { name: input.name, birthYear: input.birthYear, includeQuestions: input.includeQuestions, exclude: input.exclude }, nowFor(s.user.id));
  const token = randomBytes(24).toString("base64url");
  const now = new Date();
  const expires = new Date(now.getTime() + input.hours * 3600e3).toISOString();
  db().prepare(`INSERT INTO share_links (id, concern_id, profile_id, token_hash, created_at, expires_at, snapshot) VALUES (?,?,?,?,?,?,?)`)
    .run(newId(), id, s.profile.id, hashToken(token), now.toISOString(), expires, JSON.stringify(snapshot));
  return { url: `${new URL(req.url).origin}/s/${token}`, expiresAt: expires };
});

export const GET = route<{ id: string }>(async (_req, s, { id }) => {
  getBundle(s.profile.id, id);
  const rows = db().prepare(`SELECT id, created_at, expires_at, revoked_at, view_count FROM share_links WHERE concern_id = ? AND profile_id = ? ORDER BY created_at DESC`).all(id, s.profile.id);
  return { shares: rows };
});
