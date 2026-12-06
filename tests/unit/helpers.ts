import type { ConcernBundle, ConcernTemplate, EvidenceRecord, EvidenceKind, SourceType, Relation, RelationType } from "@/lib/domain";

let n = 0;
export function bundle(template: ConcernTemplate = "lump-swelling") {
  const b: ConcernBundle = {
    concern: { id: "c1", profileId: "p1", title: "Test", region: "underarm", template, status: "active", synthetic: true, scenario: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
    evidence: [], relations: [], schedules: [], documents: [],
  };
  const add = (kind: EvidenceKind, content: Record<string, unknown>, at: string, sourceType: SourceType = "patient_observation", originalText: string | null = null): EvidenceRecord => {
    const e: EvidenceRecord = { id: `e${++n}`, concernId: "c1", profileId: "p1", kind, occurredAt: at, recordedAt: at, sourceType, author: "You", verification: sourceType === "clinical_document" ? "document_supported" : "patient_reported", uncertainty: null, content, originalText, documentId: null, synthetic: true, revisions: 0 };
    b.evidence.push(e);
    return e;
  };
  const rel = (from: EvidenceRecord, to: EvidenceRecord, type: RelationType) => { const r: Relation = { id: `r${++n}`, fromId: from.id, toId: to.id, type }; b.relations.push(r); };
  return { b, add, rel };
}

export const obs = (over: Record<string, unknown> = {}) => ({ what: "Lump under the arm", region: "underarm", side: "left", noticedWhen: null, activity: "doing push-ups", changing: null, pain: "none", dailyImpact: null, soughtCare: null, size: null, notes: null, ...over });
