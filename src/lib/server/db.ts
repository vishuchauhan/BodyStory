import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

// SQLite via Node's built-in driver: relational tables with explicit evidence
// relationships (the "concern-based evidence graph" without a graph database).

const SCHEMA = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL DEFAULT 'self',
  authority TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  version TEXT NOT NULL,
  granted_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE TABLE IF NOT EXISTS concerns (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  region TEXT,
  template TEXT NOT NULL DEFAULT 'general',
  status TEXT NOT NULL DEFAULT 'active',
  synthetic INTEGER NOT NULL DEFAULT 0,
  scenario TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  concern_id TEXT REFERENCES concerns(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  data BLOB NOT NULL,
  extracted_text TEXT,
  extraction_status TEXT NOT NULL,
  extraction_note TEXT,
  uploaded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  concern_id TEXT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  occurred_at TEXT,
  recorded_at TEXT NOT NULL,
  source_type TEXT NOT NULL,
  author TEXT NOT NULL,
  verification TEXT NOT NULL,
  uncertainty TEXT,
  content TEXT NOT NULL,
  original_text TEXT,
  document_id TEXT REFERENCES documents(id) ON DELETE SET NULL,
  synthetic INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS evidence_concern ON evidence(concern_id);
CREATE TABLE IF NOT EXISTS evidence_revisions (
  id TEXT PRIMARY KEY,
  evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  revised_at TEXT NOT NULL,
  previous_content TEXT NOT NULL,
  previous_original TEXT,
  reason TEXT
);
CREATE TABLE IF NOT EXISTS relations (
  id TEXT PRIMARY KEY,
  concern_id TEXT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  from_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  to_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY,
  concern_id TEXT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  due_at TEXT NOT NULL,
  basis TEXT NOT NULL,
  basis_evidence_id TEXT REFERENCES evidence(id) ON DELETE SET NULL,
  label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TEXT NOT NULL,
  completed_at TEXT,
  response_evidence_id TEXT REFERENCES evidence(id) ON DELETE SET NULL,
  notified_at TEXT
);
CREATE TABLE IF NOT EXISTS share_links (
  id TEXT PRIMARY KEY,
  concern_id TEXT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  snapshot TEXT NOT NULL,
  view_count INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS concern_links (
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  a_id TEXT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  b_id TEXT NOT NULL REFERENCES concerns(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (a_id, b_id)
);
CREATE TABLE IF NOT EXISTS settings (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (user_id, key)
);
`;

const g = globalThis as unknown as { __bodystoryDb?: DatabaseSync; __bodystorySchema?: string };

export function dbPath() {
  return process.env.BODYSTORY_DB || path.join(process.cwd(), "data", "bodystory.db");
}

export function db(): DatabaseSync {
  if (!g.__bodystoryDb) {
    const file = dbPath();
    if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
    const d = new DatabaseSync(file);
    g.__bodystoryDb = d;
  }
  // The connection survives hot reloads in development; re-apply the (idempotent) schema whenever
  // it changes so newly added tables exist without restarting the server.
  if (g.__bodystorySchema !== SCHEMA) {
    g.__bodystoryDb.exec(SCHEMA);
    g.__bodystorySchema = SCHEMA;
  }
  return g.__bodystoryDb;
}

export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN");
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export const id = () => crypto.randomUUID();
