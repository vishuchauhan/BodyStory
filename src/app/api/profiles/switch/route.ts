import { z } from "zod";
import { cookies } from "next/headers";
import { body, route } from "@/lib/server/http";
import { HttpError, SESSION_COOKIE, setSessionCookies } from "@/lib/server/session";

export const POST = route(async (req, s) => {
  const { profileId } = await body(req, z.object({ profileId: z.string() }));
  if (!s.profiles.some((p) => p.id === profileId)) throw new HttpError(404, "Profile not found");
  await setSessionCookies((await cookies()).get(SESSION_COOKIE)!.value, profileId);
  return { profileId };
});
