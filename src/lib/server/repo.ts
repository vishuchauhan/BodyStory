import "server-only";
import { db, id, tx } from "./db";
import { HttpError } from "./session";
import type {
  Concern, ConcernBundle, ConcernTemplate, EvidenceKind, EvidenceRecord, Relation, RelationType,
  Schedule, SourceType, Verification,
} from "../domain";
import type { RegionId } from "../anatomy-types";

type Row = Record<string, unknown>;

const toConcern = (r: Row): Concern => ({
  id: r.id as string, profileId: r.profile_id as string, title: r.title as string,
  region: (r.region as RegionId) ?? null, template: r.template as ConcernTemplate,
  status: r.status as Concern["status"], synthetic: !!r.synthetic, scenario: (r.scenario as string) ?? null,
  createdAt: r.created_at as string, updatedAt: r.updated_at as string,
});

const toEvidence = (r: Row): EvidenceRecord => ({
  id: r.id as string, concernId: r.concern_id as string, profileId: r.profile_id as string,
  kind: r.kind as EvidenceKind, occurredAt: (r.occurred_at as string) ?? null, recordedAt: r.recorded_at as string,
  sourceType: r.source_type as SourceType, author: r.author as string, verification: r.verification as Verification,
  uncertainty: (r.uncertainty as string) ?? null, content: JSON.parse(r.content as string),
  originalText: (r.original_text as string) ?? null, documentId: (r.document_id as string) ?? null,
  synthetic: !!r.synthetic, revisions: Number(r.revisions ?? 0),
});

const toSchedule = (r: Row): Schedule => ({
  id: r.id as string, concernId: r.concern_id as string, profileId: r.profile_id as string, dueAt: r.due_at as string,
  basis: r.basis as Schedule["basis"], basisEvidenceId: (r.basis_evidence_id as string) ?? null, label: r.label as string,
  status: r.status as Schedule["status"], createdAt: r.created_at as string, completedAt: (r.completed_at as string) ?? null,
  responseEvidenceId: (r.response_evidence_id as string) ?? null,
});

// ---------- Concerns ----------
export function listArchivedConcerns(profileId: string): Concern[] {
  return (db().prepare(`SELECT * FROM concerns WHERE profile_id = ? AND status = 'archived' ORDER BY updated_at DESC`).all(profileId) as Row[]).map(toConcern);
}

/** Manual links between stories. The person decides; BodyStory never assumes two concerns are connected. */
export function linkConcerns(profileId: string, a: string, b: string) {
  if (a === b) throw new HttpError(400, "A story can't be linked to itself");
  getConcern(profileId, a); getConcern(profileId, b);
  const [x, y] = a < b ? [a, b] : [b, a];
  db().prepare(`INSERT OR IGNORE INTO concern_links (profile_id, a_id, b_id, created_at) VALUES (?, ?, ?, ?)`).run(profileId, x, y, new Date().toISOString());
}
export function unlinkConcerns(profileId: string, a: string, b: string) {
  const [x, y] = a < b ? [a, b] : [b, a];
  db().prepare(`DELETE FROM concern_links WHERE profile_id = ? AND a_id = ? AND b_id = ?`).run(profileId, x, y);
}
export function linkedConcerns(profileId: string, id: string): { id: string; title: string }[] {
  return (db().prepare(`SELECT c.id, c.title FROM concern_links l JOIN concerns c ON c.id = CASE WHEN l.a_id = ? THEN l.b_id ELSE l.a_id END WHERE l.profile_id = ? AND (l.a_id = ? OR l.b_id = ?)`).all(id, profileId, id, id) as Row[]).map((r) => ({ id: String(r.id), title: String(r.title) }));
}

/** Clinics this profile has recorded before (for autocomplete). Only names/addresses the person typed. */
export function listKnownFacilities(profileId: string): { name: string; address: string | null }[] {
  const rows = db().prepare(`SELECT content FROM evidence WHERE profile_id = ? AND kind = 'encounter' ORDER BY recorded_at DESC`).all(profileId) as { content: string }[];
  const seen = new Map<string, string | null>();
  for (const r of rows) {
    const c = JSON.parse(r.content) as { facilityName?: string | null; facilityAddress?: string | null };
    if (c.facilityName && !seen.has(c.facilityName)) seen.set(c.facilityName, c.facilityAddress ?? null);
  }
  return [...seen].slice(0, 20).map(([name, address]) => ({ name, address }));
}

export function listConcerns(profileId: string): Concern[] {
  return (db().prepare(`SELECT * FROM concerns WHERE profile_id = ? AND status != 'archived' ORDER BY updated_at DESC`).all(profileId) as Row[]).map(toConcern);
}

/** Fetch a concern only if it belongs to the given profile (prevents cross-profile/user access). */
export function getConcern(profileId: string, concernId: string): Concern {
  const r = db().prepare(`SELECT * FROM concerns WHERE id = ? AND profile_id = ?`).get(concernId, profileId) as Row | undefined;
  if (!r) throw new HttpError(404, "Story not found");
  return toConcern(r);
}

export function createConcern(profileId: string, input: { title: string; region: RegionId | null; template: ConcernTemplate; synthetic?: boolean; scenario?: string | null; at?: string }): Concern {
  const now = input.at ?? new Date().toISOString();
  const cid = id();
  db().prepare(`INSERT INTO concerns (id, profile_id, title, region, template, status, synthetic, scenario, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`)
    .run(cid, profileId, input.title, input.region, input.template, input.synthetic ? 1 : 0, input.scenario ?? null, now, now);
  return getConcern(profileId, cid);
}

export function updateConcern(profileId: string, concernId: string, patch: Partial<Pick<Concern, "title" | "status">>) {
  const c = getConcern(profileId, concernId);
  db().prepare(`UPDATE concerns SET title = ?, status = ?, updated_at = ? WHERE id = ?`)
    .run(patch.title ?? c.title, patch.status ?? c.status, new Date().toISOString(), c.id);
}

export function deleteConcern(profileId: string, concernId: string) {
  const c = getConcern(profileId, concernId);
  db().prepare(`DELETE FROM concerns WHERE id = ?`).run(c.id); // cascades to evidence, relations, documents, schedules, shares
}

export function touchConcern(concernId: string, at?: string) {
  db().prepare(`UPDATE concerns SET updated_at = ? WHERE id = ?`).run(at ?? new Date().toISOString(), concernId);
}

// ---------- Evidence ----------
export interface NewEvidence {
  kind: EvidenceKind;
  content: Record<string, unknown>;
  sourceType: SourceType;
  verification?: Verification;
  occurredAt?: string | null;
  recordedAt?: string;
  author?: string;
  uncertainty?: string | null;
  originalText?: string | null;
  documentId?: string | null;
  synthetic?: boolean;
}

export function addEvidence(profileId: string, concernId: string, e: NewEvidence): EvidenceRecord {
  const c = getConcern(profileId, concernId);
  const eid = id();
  const recorded = e.recordedAt ?? new Date().toISOString();
  // A patient's recollection can never be stored as document-supported.
  let verification: Verification = e.verification ?? (e.sourceType === "clinical_document" ? "document_supported" : "patient_reported");
  if (e.sourceType !== "clinical_document" && verification === "document_supported") verification = "patient_reported";
  if (e.documentId) {
    const d = db().prepare(`SELECT id FROM documents WHERE id = ? AND profile_id = ?`).get(e.documentId, profileId);
    if (!d) throw new HttpError(400, "Unknown document");
  }
  db().prepare(`INSERT INTO evidence (id, concern_id, profile_id, kind, occurred_at, recorded_at, source_type, author, verification, uncertainty, content, original_text, document_id, synthetic) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(eid, c.id, profileId, e.kind, e.occurredAt ?? null, recorded, e.sourceType, e.author ?? "You", verification,
      e.uncertainty ?? null, JSON.stringify(e.content), e.originalText ?? null, e.documentId ?? null, e.synthetic || c.synthetic ? 1 : 0);
  touchConcern(c.id, recorded);
  return getEvidence(profileId, eid);
}

export function getEvidence(profileId: string, evidenceId: string): EvidenceRecord {
  const r = db().prepare(`SELECT e.*, (SELECT COUNT(*) FROM evidence_revisions v WHERE v.evidence_id = e.id) AS revisions FROM evidence e WHERE e.id = ? AND e.profile_id = ? AND e.deleted_at IS NULL`).get(evidenceId, profileId) as Row | undefined;
  if (!r) throw new HttpError(404, "Entry not found");
  return toEvidence(r);
}

/** Corrections keep a revision history; the original statement is never silently overwritten. */
export function reviseEvidence(profileId: string, evidenceId: string, patch: { content?: Record<string, unknown>; originalText?: string | null; occurredAt?: string | null }, reason: string | null) {
  const e = getEvidence(profileId, evidenceId);
  tx(() => {
    db().prepare(`INSERT INTO evidence_revisions (id, evidence_id, revised_at, previous_content, previous_original, reason) VALUES (?,?,?,?,?,?)`)
      .run(id(), e.id, new Date().toISOString(), JSON.stringify(e.content), e.originalText, reason);
    db().prepare(`UPDATE evidence SET content = ?, original_text = ?, occurred_at = ? WHERE id = ?`)
      .run(JSON.stringify({ ...e.content, ...(patch.content ?? {}) }), patch.originalText !== undefined ? patch.originalText : e.originalText,
        patch.occurredAt !== undefined ? patch.occurredAt : e.occurredAt, e.id);
  });
  touchConcern(e.concernId);
  return getEvidence(profileId, evidenceId);
}

export function listRevisions(profileId: string, evidenceId: string) {
  getEvidence(profileId, evidenceId);
  return db().prepare(`SELECT revised_at, previous_content, previous_original, reason FROM evidence_revisions WHERE evidence_id = ? ORDER BY revised_at DESC`).all(evidenceId) as Row[];
}

export function removeEvidence(profileId: string, evidenceId: string) {
  const e = getEvidence(profileId, evidenceId);
  db().prepare(`UPDATE evidence SET deleted_at = ? WHERE id = ?`).run(new Date().toISOString(), e.id);
  db().prepare(`DELETE FROM relations WHERE from_id = ? OR to_id = ?`).run(e.id, e.id);
}

export function relate(concernId: string, fromId: string, toId: string, type: RelationType) {
  db().prepare(`INSERT INTO relations (id, concern_id, from_id, to_id, type, created_at) VALUES (?,?,?,?,?,?)`).run(id(), concernId, fromId, toId, type, new Date().toISOString());
}

// ---------- Schedules ----------
export function addSchedule(profileId: string, concernId: string, s: { dueAt: string; basis: Schedule["basis"]; basisEvidenceId?: string | null; label: string; createdAt?: string }): Schedule {
  const c = getConcern(profileId, concernId);
  const sid = id();
  db().prepare(`INSERT INTO schedules (id, concern_id, profile_id, due_at, basis, basis_evidence_id, label, status, created_at) VALUES (?,?,?,?,?,?,?, 'scheduled', ?)`)
    .run(sid, c.id, profileId, s.dueAt, s.basis, s.basisEvidenceId ?? null, s.label, s.createdAt ?? new Date().toISOString());
  return getSchedule(profileId, sid);
}

export function getSchedule(profileId: string, scheduleId: string): Schedule {
  const r = db().prepare(`SELECT * FROM schedules WHERE id = ? AND profile_id = ?`).get(scheduleId, profileId) as Row | undefined;
  if (!r) throw new HttpError(404, "Check-in not found");
  return toSchedule(r);
}

export function listSchedules(profileId: string): (Schedule & { concernTitle: string })[] {
  return (db().prepare(`SELECT s.*, c.title AS concern_title FROM schedules s JOIN concerns c ON c.id = s.concern_id WHERE s.profile_id = ? AND c.status != 'archived' ORDER BY s.due_at`).all(profileId) as Row[])
    .map((r) => ({ ...toSchedule(r), concernTitle: r.concern_title as string }));
}

export function completeSchedule(profileId: string, scheduleId: string, responseEvidenceId: string | null, status: "completed" | "dismissed" = "completed") {
  const s = getSchedule(profileId, scheduleId);
  db().prepare(`UPDATE schedules SET status = ?, completed_at = ?, response_evidence_id = ? WHERE id = ?`).run(status, new Date().toISOString(), responseEvidenceId, s.id);
}

export function rescheduleSchedule(profileId: string, scheduleId: string, dueAt: string) {
  const s = getSchedule(profileId, scheduleId);
  db().prepare(`UPDATE schedules SET due_at = ?, notified_at = NULL WHERE id = ?`).run(dueAt, s.id);
}

export function markNotified(profileId: string, scheduleIds: string[]) {
  const st = db().prepare(`UPDATE schedules SET notified_at = ? WHERE id = ? AND profile_id = ?`);
  for (const s of scheduleIds) st.run(new Date().toISOString(), s, profileId);
}

// ---------- Documents ----------
export function addDocument(profileId: string, concernId: string | null, d: { filename: string; mime: string; data: Uint8Array; extractedText: string | null; status: string; note: string | null }) {
  if (concernId) getConcern(profileId, concernId);
  const did = id();
  db().prepare(`INSERT INTO documents (id, profile_id, concern_id, filename, mime, size, data, extracted_text, extraction_status, extraction_note, uploaded_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run(did, profileId, concernId, d.filename, d.mime, d.data.byteLength, d.data, d.extractedText, d.status, d.note, new Date().toISOString());
  return did;
}

export function attachDocument(profileId: string, documentId: string, concernId: string) {
  getConcern(profileId, concernId);
  db().prepare(`UPDATE documents SET concern_id = ? WHERE id = ? AND profile_id = ?`).run(concernId, documentId, profileId);
}

export function getDocument(profileId: string, documentId: string) {
  const r = db().prepare(`SELECT * FROM documents WHERE id = ? AND profile_id = ?`).get(documentId, profileId) as Row | undefined;
  if (!r) throw new HttpError(404, "Document not found");
  return {
    id: r.id as string, concernId: (r.concern_id as string) ?? null, filename: r.filename as string, mime: r.mime as string,
    size: Number(r.size), data: r.data as Uint8Array, extractedText: (r.extracted_text as string) ?? null,
    extractionStatus: r.extraction_status as string, extractionNote: (r.extraction_note as string) ?? null, uploadedAt: r.uploaded_at as string,
  };
}

// ---------- Bundle ----------
export function getBundle(profileId: string, concernId: string): ConcernBundle {
  const concern = getConcern(profileId, concernId);
  const evidence = (db().prepare(`SELECT e.*, (SELECT COUNT(*) FROM evidence_revisions v WHERE v.evidence_id = e.id) AS revisions FROM evidence e WHERE e.concern_id = ? AND e.deleted_at IS NULL ORDER BY COALESCE(e.occurred_at, e.recorded_at), e.recorded_at`).all(concern.id) as Row[]).map(toEvidence);
  const relations = (db().prepare(`SELECT id, from_id, to_id, type FROM relations WHERE concern_id = ?`).all(concern.id) as Row[])
    .map((r) => ({ id: r.id as string, fromId: r.from_id as string, toId: r.to_id as string, type: r.type as RelationType }) satisfies Relation);
  const schedules = (db().prepare(`SELECT * FROM schedules WHERE concern_id = ? ORDER BY due_at`).all(concern.id) as Row[]).map(toSchedule);
  const documents = (db().prepare(`SELECT id, filename, mime, size, extraction_status, uploaded_at FROM documents WHERE concern_id = ? ORDER BY uploaded_at`).all(concern.id) as Row[])
    .map((r) => ({ id: r.id as string, filename: r.filename as string, mime: r.mime as string, size: Number(r.size), extractionStatus: r.extraction_status as string, uploadedAt: r.uploaded_at as string }));
  return { concern, evidence, relations, schedules, documents };
}

export function allEvidenceRegions(profileId: string) {
  return db().prepare(`SELECT id, title, region FROM concerns WHERE profile_id = ? AND status = 'active' AND region IS NOT NULL`).all(profileId).map((r) => ({ ...r })) as { id: string; title: string; region: RegionId }[];
}

// ---------- Profiles ----------
export function addProfile(userId: string, name: string, relationship: string, authority: string) {
  const pid = id();
  db().prepare(`INSERT INTO profiles (id, user_id, name, relationship, authority, created_at) VALUES (?,?,?,?,?,?)`).run(pid, userId, name, relationship, authority, new Date().toISOString());
  return pid;
}

export function deleteProfile(userId: string, profileId: string) {
  const r = db().prepare(`SELECT relationship FROM profiles WHERE id = ? AND user_id = ?`).get(profileId, userId) as Row | undefined;
  if (!r) throw new HttpError(404, "Profile not found");
  if (r.relationship === "self") throw new HttpError(400, "Your own profile can only be removed by deleting all data.");
  db().prepare(`DELETE FROM profiles WHERE id = ?`).run(profileId);
}

export function deleteUser(userId: string) {
  db().prepare(`DELETE FROM users WHERE id = ?`).run(userId); // cascades everything owned by the user
}

export function resetProfileData(profileId: string) {
  db().prepare(`DELETE FROM concerns WHERE profile_id = ?`).run(profileId);
  db().prepare(`DELETE FROM documents WHERE profile_id = ?`).run(profileId);
}

export function exportUser(userId: string) {
  const profiles = db().prepare(`SELECT id, name, relationship, created_at FROM profiles WHERE user_id = ?`).all(userId) as Row[];
  return profiles.map((p) => ({
    profile: p,
    concerns: listConcerns(p.id as string).map((c) => {
      const b = getBundle(p.id as string, c.id);
      return { ...b, documents: b.documents };
    }),
  }));
}
