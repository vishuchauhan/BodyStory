import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { linkConcerns, linkedConcerns, unlinkConcerns } from "@/lib/server/repo";

const Input = z.object({ otherId: z.string().max(64) });
export const GET = route<{ id: string }>(async (_req, s, { id }) => ({ links: linkedConcerns(s.profile.id, id) }));
export const POST = route<{ id: string }>(async (req, s, { id }) => { const { otherId } = await body(req, Input); linkConcerns(s.profile.id, id, otherId); return { ok: true }; });
export const DELETE = route<{ id: string }>(async (req, s, { id }) => { const { otherId } = await body(req, Input); unlinkConcerns(s.profile.id, id, otherId); return { ok: true }; });
