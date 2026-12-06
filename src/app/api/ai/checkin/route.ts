import { z } from "zod";
import { body, publicRoute } from "@/lib/server/http";
import { interpretCheckin } from "@/lib/ai/service";

export const POST = publicRoute(async (req) => {
  const { text } = await body(req, z.object({ text: z.string().trim().min(1).max(2000) }));
  return interpretCheckin(text);
});
