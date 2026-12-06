import { z } from "zod";
import { body, publicRoute } from "@/lib/server/http";
import { captureObservation } from "@/lib/ai/service";

// Public: helps someone describe a change before they have an account. Nothing is stored.
export const POST = publicRoute(async (req) => {
  const { text } = await body(req, z.object({ text: z.string().trim().min(3).max(2000) }));
  return captureObservation(text);
});
