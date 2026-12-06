import type { EvidenceRecord } from "@/lib/domain";
import { CHANGE_LABEL, KIND_LABEL, formatSize } from "@/lib/domain";

const s = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function fmt(iso: string | null | undefined, withTime = false) {
  if (!iso) return "Date not recorded";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });
}

export function describe(e: EvidenceRecord): { title: string; body: string | null; details: [string, string][] } {
  const c = e.content;
  switch (e.kind) {
    case "observation": {
      const details: [string, string][] = [];
      if (s(c.noticedWhen)) details.push(["First noticed", String(c.noticedWhen)]);
      if (s(c.activity)) details.push(["Doing at the time", String(c.activity)]);
      if (c.pain) details.push(["Pain", c.pain === "none" ? "None reported" : String(c.pain)]);
      if (c.changing) details.push(["Changing", String(c.changing).replace("-", " ")]);
      if (c.dailyImpact) details.push(["Daily impact", String(c.dailyImpact).replace("-", " ")]);
      if (c.side) details.push(["Side", String(c.side)]);
      const size = formatSize(c.size as never);
      if (size) details.push(["Size", size]);
      if (s(c.notes)) details.push(["Notes", String(c.notes)]);
      return { title: String(c.what ?? "Observation"), body: null, details };
    }
    case "assumption": return { title: `“${c.text}”`, body: "Your interpretation — kept separate from what you observed.", details: [] };
    case "encounter": {
      const details: [string, string][] = [];
      if (s(c.facilityName)) details.push(["Clinic", String(c.facilityName) + (s(c.facilityAddress) ? ` — ${c.facilityAddress}` : "")]);
      if (s(c.setting)) details.push(["Type of place", String(c.setting)]);
      if (s(c.providerName)) details.push(["Provider", String(c.providerName)]);
      if (s(c.followUpContact)) details.push(["Follow-up contact", String(c.followUpContact)]);
      if (s(c.reason)) details.push(["Reason", String(c.reason)]);
      details.push(["Visit notes available to you", c.notesAvailable === "yes" ? "Yes" : c.notesAvailable === "no" ? "No" : "Unknown"]);
      details.push(["Captured by", c.captureMethod === "voice" ? "Voice note" : c.captureMethod === "document" ? "Document" : c.captureMethod === "seed" ? "Synthetic demo" : c.captureMethod === "conversation" ? "Conversation with the Companion" : "Typed"]);
      if (c.extractedBy && c.extractedBy !== "manual") details.push(["Extraction", c.extractedBy === "claude" ? "Claude (AI), confirmed by you" : "Rule-based demo engine, confirmed by you"]);
      return { title: `${s(c.providerType) ?? "Healthcare visit"}`, body: s(c.date) ? null : "Visit date not recorded", details };
    }
    case "checkin": {
      const details: [string, string][] = [];
      if (c.followedInstructions && c.followedInstructions !== "not-applicable") details.push(["Followed recommendations", String(c.followedInstructions)]);
      if (c.managementHelped && c.managementHelped !== "not-applicable") details.push(["Management helped", String(c.managementHelped)]);
      if (s(c.newObservations)) details.push(["New observations", String(c.newObservations)]);
      const size = formatSize(c.size as never);
      if (size) details.push(["Size", size]);
      if (s(c.remember)) details.push(["To remember", String(c.remember)]);
      return { title: CHANGE_LABEL[c.status as keyof typeof CHANGE_LABEL] ?? "Update", body: s(c.note), details };
    }
    case "document": return { title: String(c.filename ?? "Document"), body: "Original preserved", details: [] };
    case "question": return { title: String(c.text), body: c.status === "answered" ? `Answered: ${c.answer ?? ""}` : null, details: [] };
    default: return { title: String(c.text ?? KIND_LABEL[e.kind]), body: null, details: [] };
  }
}

export const EDITABLE_FIELD: Partial<Record<EvidenceRecord["kind"], string>> = {
  observation: "what", assumption: "text", context: "text", assessment: "text", management: "text",
  recovery_expectation: "text", follow_up: "text", reassessment: "text", note: "text", question: "text",
};
