import { route } from "@/lib/server/http";
import { exportUser } from "@/lib/server/repo";

export const GET = route(async (_req, s) => {
  const data = { exportedAt: new Date().toISOString(), note: "Your BodyStory data. Documents are listed by name; download originals from each story.", profiles: exportUser(s.user.id) };
  return new Response(JSON.stringify(data, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="bodystory-export.json"', "cache-control": "no-store" } });
});
