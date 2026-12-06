import { z } from "zod";
import { body, publicRoute, route } from "@/lib/server/http";
import { clearSessionCookies, createUserWithSession, getSession, setSessionCookies } from "@/lib/server/session";
import { deleteUser } from "@/lib/server/repo";

const Create = z.object({
  displayName: z.string().trim().min(1).max(60),
  consents: z.array(z.enum(["store-health-info", "understand-not-medical-advice"])).min(2),
});

export const POST = publicRoute(async (req) => {
  const existing = await getSession();
  if (existing) return { userId: existing.user.id, profileId: existing.profile.id, existing: true };
  const input = await body(req, Create);
  const { token, userId, profileId } = createUserWithSession(input.displayName, input.consents);
  await setSessionCookies(token, profileId);
  return { userId, profileId };
});

/** Permanently deletes the account and every profile, story, document and share link. */
export const DELETE = route(async (_req, s) => {
  deleteUser(s.user.id);
  await clearSessionCookies();
  return { deleted: true };
});
