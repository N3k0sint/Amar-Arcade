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
    initPromise = db
      .execute(`
        CREATE TABLE IF NOT EXISTS scores (
          nickname TEXT PRIMARY KEY,
          audit_run INTEGER DEFAULT 0,
          approve_reject INTEGER DEFAULT 0,
          integrity_swipe INTEGER DEFAULT 0,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `)
      .catch((err) => {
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
