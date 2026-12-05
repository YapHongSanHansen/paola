// Writes a consistent copy of the SQLite database, safe while PaoLa is running.
//
// On the home server:
//   docker compose exec app node scripts/backup-db.mjs
// writes /app/backups/paola-YYYY-MM-DD-HHMM.db, which is
// /mnt/Storage1/backups/paola on the host.
//
// Restore: stop the app, copy a backup over
// /mnt/Storage1/app-data/paola/data/paola.db (remove paola.db-wal and
// paola.db-shm), then start the app again.
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dataDir = process.env.PAOLA_DATA_DIR || path.join(process.cwd(), "data");
const source = path.join(dataDir, "paola.db");
const backupDir = process.argv[2] || path.join(process.cwd(), "backups");

if (!existsSync(source)) {
  console.error(`No database at ${source}`);
  process.exit(1);
}
mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().slice(0, 16).replace("T", "-").replace(":", "");
const target = path.join(backupDir, `paola-${stamp}.db`);
if (existsSync(target)) {
  console.error(`${target} already exists`);
  process.exit(1);
}

const db = new DatabaseSync(source, { readOnly: true });
db.exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`);
db.close();
console.log(`Backed up to ${target}`);
