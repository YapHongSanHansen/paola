import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/*
 * PaoLa keeps its data in one SQLite file, using the SQLite built into
 * Node.js (no database server or extra package). On the home server the file
 * lives in /mnt/Storage1/app-data/paola/data, mounted at PAOLA_DATA_DIR.
 */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS runners (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  name_key   TEXT NOT NULL UNIQUE,
  color      TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  joined_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS territories (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  owner_id    TEXT NOT NULL REFERENCES runners(id),
  path        TEXT NOT NULL,
  captured_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS capture_events (
  id             TEXT PRIMARY KEY,
  actor_id       TEXT NOT NULL REFERENCES runners(id),
  target_id      TEXT REFERENCES runners(id),
  territory_id   TEXT NOT NULL REFERENCES territories(id),
  territory_name TEXT NOT NULL,
  action         TEXT NOT NULL,
  points         INTEGER NOT NULL,
  at             INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS capture_events_actor_at ON capture_events(actor_id, at);
CREATE INDEX IF NOT EXISTS capture_events_at ON capture_events(at);

CREATE TABLE IF NOT EXISTS runs (
  id          TEXT PRIMARY KEY,
  runner_id   TEXT NOT NULL REFERENCES runners(id),
  distance_km REAL NOT NULL,
  seconds     INTEGER NOT NULL,
  ended_at    INTEGER NOT NULL,
  captured    TEXT NOT NULL,
  route       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS runs_ended_at ON runs(ended_at);
`;

// Kept on globalThis so dev-server reloads reuse one connection.
const store = globalThis as typeof globalThis & { __paolaDb?: DatabaseSync };

export function dataDir(): string {
  return process.env.PAOLA_DATA_DIR || path.join(process.cwd(), "data");
}

/** Opens the database on first use, creating the file and tables if needed. */
export function getDb(): DatabaseSync {
  if (!store.__paolaDb) {
    const dir = dataDir();
    mkdirSync(dir, { recursive: true });
    const db = new DatabaseSync(path.join(dir, "paola.db"));
    db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
    db.exec(SCHEMA);
    store.__paolaDb = db;
  }
  return store.__paolaDb;
}

/** Runs `fn` as one all-or-nothing database transaction. */
export function transaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
