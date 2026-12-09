import { createClient } from '@libsql/client';

const globalForDb = globalThis;

function createDbClient() {
  const url = process.env.TURSO_DATABASE_URL || 'file:local.db';
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

  return createClient({
    url,
    ...(authToken ? { authToken } : {}),
  });
}

export const db = globalForDb.__amarLibsqlClient || createDbClient();
if (process.env.NODE_ENV !== 'production') {
  globalForDb.__amarLibsqlClient = db;
}

let initPromise = globalForDb.__amarLibsqlInitPromise || null;

export async function getDb() {
  if (!initPromise) {
    initPromise = (async () => {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS scores (
          nickname TEXT PRIMARY KEY,
          audit_run INTEGER DEFAULT 0,
          approve_reject INTEGER DEFAULT 0,
          integrity_swipe INTEGER DEFAULT 0,
          whistleblower INTEGER DEFAULT 0,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      // Safely add whistleblower, hidden, and owner_token columns to existing Turso / SQLite tables
      for (const colSql of [
        `ALTER TABLE scores ADD COLUMN whistleblower INTEGER DEFAULT 0`,
        `ALTER TABLE scores ADD COLUMN hidden INTEGER DEFAULT 0`,
        `ALTER TABLE scores ADD COLUMN owner_token TEXT DEFAULT ''`,
      ]) {
        try {
          await db.execute(colSql);
        } catch {
          // Column already exists
        }
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });

    if (process.env.NODE_ENV !== 'production') {
      globalForDb.__amarLibsqlInitPromise = initPromise;
    }
  }

  await initPromise;
  return db;
}
