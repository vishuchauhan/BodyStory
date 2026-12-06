import { route } from "@/lib/server/http";
import { getDocument } from "@/lib/server/repo";

export const GET = route<{ id: string }>(async (_req, s, { id }) => {
  const d = getDocument(s.profile.id, id);
  return new Response(Buffer.from(d.data), {
    headers: {
      "content-type": d.mime,
      "content-disposition": `inline; filename="${encodeURIComponent(d.filename)}"`,
      "cache-control": "private, no-store",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
});
