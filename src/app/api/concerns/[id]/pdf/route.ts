import { route } from "@/lib/server/http";
import { getBundle } from "@/lib/server/repo";
import { buildHealthStory, parseExclude } from "@/lib/engine/summary";
import { renderStoryPdf } from "@/lib/server/pdf";
import { nowFor } from "@/lib/server/session";

export const GET = route<{ id: string }>(async (req, s, { id }) => {
  const u = new URL(req.url);
  const story = buildHealthStory(getBundle(s.profile.id, id), { name: u.searchParams.get("name"), birthYear: u.searchParams.get("birthYear"), includeQuestions: u.searchParams.get("questions") !== "0", exclude: parseExclude(u.searchParams.get("exclude")) }, nowFor(s.user.id));
  const bytes = await renderStoryPdf(story);
  return new Response(Buffer.from(bytes), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="health-story-${story.concern.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.pdf"`, "cache-control": "private, no-store" },
  });
});
