import { body, route } from "@/lib/server/http";
import { getBundle } from "@/lib/server/repo";
import { nowFor } from "@/lib/server/session";
import { analyze } from "@/lib/engine/gaps";
import { EncounterInput, saveEncounter } from "@/lib/server/actions";

export const POST = route<{ id: string }>(async (req, s, { id }) => {
  const result = saveEncounter(s, id, await body(req, EncounterInput));
  return { ...result, analysis: analyze(getBundle(s.profile.id, id), nowFor(s.user.id)) };
});
