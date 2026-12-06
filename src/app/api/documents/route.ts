import { route } from "@/lib/server/http";
import { addDocument } from "@/lib/server/repo";
import { HttpError } from "@/lib/server/session";

const MAX = 10 * 1024 * 1024;
const ALLOWED = ["application/pdf", "text/plain", "image/png", "image/jpeg", "image/webp", "image/heic"];

async function extract(mime: string, bytes: Uint8Array): Promise<{ text: string | null; status: string; note: string | null }> {
  try {
    if (mime === "text/plain") {
      const text = new TextDecoder().decode(bytes).trim();
      return text ? { text, status: "extracted", note: null } : { text: null, status: "failed", note: "The file was empty." };
    }
    if (mime === "application/pdf") {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const { text } = await extractText(pdf, { mergePages: true });
      const t = (Array.isArray(text) ? text.join("\n") : String(text)).trim();
      return t.length > 10
        ? { text: t, status: "extracted", note: null }
        : { text: null, status: "failed", note: "This PDF looks like a scanned image, so its text couldn't be read. The original is saved — please type the key details." };
    }
    return { text: null, status: "not_extracted", note: "Text isn't read automatically from photos in this prototype. The original is saved — please type the key details from it." };
  } catch {
    return { text: null, status: "failed", note: "We couldn't read this document. The original is saved — please type the key details." };
  }
}

export const POST = route(async (req, s) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file received");
  if (file.size > MAX) throw new HttpError(413, "Files must be under 10 MB.");
  const mime = file.type || "application/octet-stream";
  if (!ALLOWED.includes(mime)) throw new HttpError(415, "Please upload a PDF, a photo (PNG, JPEG, WebP, HEIC) or a text file.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const concernId = (form.get("concernId") as string) || null;
  const ex = await extract(mime, bytes);
  const id = addDocument(s.profile.id, concernId, { filename: file.name.slice(0, 120), mime, data: bytes, extractedText: ex.text, status: ex.status, note: ex.note });
  return { documentId: id, status: ex.status, note: ex.note, textPreview: ex.text?.slice(0, 4000) ?? null, filename: file.name };
});
