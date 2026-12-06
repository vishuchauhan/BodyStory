import { z } from "zod";
import { cookies } from "next/headers";
import { body, route } from "@/lib/server/http";
import { addProfile } from "@/lib/server/repo";
import { SESSION_COOKIE, setSessionCookies } from "@/lib/server/session";

const Add = z.object({
  name: z.string().trim().min(1).max(60),
  relationship: z.enum(["child", "family", "caregiving"]),
  authority: z.enum(["parent/guardian", "permission granted", "caregiver with permission"]),
  confirm: z.literal(true),
});

export const POST = route(async (req, s) => {
  const input = await body(req, Add);
  const id = addProfile(s.user.id, input.name, input.relationship, input.authority);
  await setSessionCookies((await cookies()).get(SESSION_COOKIE)!.value, id);
  return { profileId: id };
});
