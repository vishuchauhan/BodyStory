import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { deleteConcern, getBundle, updateConcern } from "@/lib/server/repo";
import { analyze } from "@/lib/engine/gaps";
import { nowFor } from "@/lib/server/session";

export const GET = route<{ id: string }>(async (_req, s, { id }) => {
  const b = getBundle(s.profile.id, id);
  return { bundle: b, analysis: analyze(b, nowFor(s.user.id)) };
});

export const PATCH = route<{ id: string }>(async (req, s, { id }) => {
  const patch = await body(req, z.object({ title: z.string().trim().min(1).max(80).optional(), status: z.enum(["active", "resolved", "archived"]).optional() }));
  updateConcern(s.profile.id, id, patch);
  return { ok: true };
});

export const DELETE = route<{ id: string }>(async (_req, s, { id }) => {
  deleteConcern(s.profile.id, id);
  return { deleted: true };
});
