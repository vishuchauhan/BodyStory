import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { extractEncounter } from "@/lib/ai/service";
import { getDocument } from "@/lib/server/repo";
import { HttpError, nowFor } from "@/lib/server/session";

export const POST = route(async (req, s) => {
  const input = await body(req, z.object({ text: z.string().max(20000).optional(), documentId: z.string().optional() }));
  let text = input.text?.trim() ?? "";
  let isDocument = false;
  if (input.documentId) {
    const d = getDocument(s.profile.id, input.documentId);
    if (!d.extractedText) throw new HttpError(422, d.extractionNote ?? "No text could be read from this document.");
    text = d.extractedText;
    isDocument = true;
  }
  if (text.length < 5) throw new HttpError(400, "Tell us a little about the visit first.");
  const result = await extractEncounter(text, { isDocument, now: nowFor(s.user.id) });
  return { ...result, isDocument, sourceText: text };
});
