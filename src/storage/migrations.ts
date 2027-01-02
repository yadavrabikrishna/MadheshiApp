import type { SqlDatabase } from './types';

export interface Migration {
  /** Contiguous, starting at 1. Never change a migration that has shipped. */
  version: number;
  name: string;
  statements: string[];
}

/**
 * Append new migrations here. The schema version is
 * stored in SQLite's `PRAGMA user_version`.
 */
export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'create_preferences',
    statements: [
      `CREATE TABLE preferences (
         key TEXT PRIMARY KEY NOT NULL,
         value TEXT NOT NULL,
         updated_at INTEGER NOT NULL
       )`,
    ],
  },
  {
    version: 2,
    name: 'create_article_bookmarks',
    // Explicit user bookmarks. Deliberately its own table with no link to any
    // news cache: each row holds a complete article snapshot (`snapshot`, JSON)
    // and the time it was first saved, so automatic cache cleanup can never
    // remove a bookmark and a saved article can be shown without a network.
    statements: [
      `CREATE TABLE article_bookmarks (
         article_id INTEGER PRIMARY KEY NOT NULL,
         title TEXT NOT NULL,
         snapshot_version INTEGER NOT NULL,
         snapshot TEXT NOT NULL,
         saved_at INTEGER NOT NULL
       )`,
      `CREATE INDEX idx_article_bookmarks_saved_at
         ON article_bookmarks (saved_at DESC)`,
    ],
  },
  {
    version: 3,
    name: 'create_news_cache',
    // The evictable offline cache for the News feed and for articles that were
    // opened. Separate from `article_bookmarks` (no link of any kind): trimming
    // or clearing these tables never touches a saved article.
    statements: [
      `CREATE TABLE news_feed_cache (
         post_id INTEGER PRIMARY KEY NOT NULL,
         position INTEGER NOT NULL,
         snapshot TEXT NOT NULL,
         cached_at INTEGER NOT NULL
       )`,
      `CREATE TABLE news_article_cache (
         article_id INTEGER PRIMARY KEY NOT NULL,
         snapshot_version INTEGER NOT NULL,
         snapshot TEXT NOT NULL,
         cached_at INTEGER NOT NULL
       )`,
      `CREATE INDEX idx_news_article_cache_cached_at
         ON news_article_cache (cached_at DESC)`,
    ],
  },
  {
    version: 4,
    name: 'create_calculation_history',
    // One table, but every query is scoped by `calculator_type`: each
    // calculator has its own history. `id` is a stable client-generated ID,
    // `account_id` stays NULL until account sync exists, and `deleted_at` is a
    // tombstone (payload and result are blanked when it is set) so a future
    // sync layer can propagate deletes. `fingerprint` identifies a calculation
    // by its inputs, so a repeat updates the same row.
    statements: [
      `CREATE TABLE calculation_history (
         id TEXT PRIMARY KEY NOT NULL,
         calculator_type TEXT NOT NULL,
         fingerprint TEXT NOT NULL,
         snapshot_version INTEGER NOT NULL,
         payload TEXT NOT NULL,
         result TEXT NOT NULL,
         pinned INTEGER NOT NULL DEFAULT 0,
         pinned_at INTEGER,
         calculated_at INTEGER NOT NULL,
         created_at INTEGER NOT NULL,
         updated_at INTEGER NOT NULL,
         deleted_at INTEGER,
         account_id TEXT
       )`,
      `CREATE UNIQUE INDEX idx_calculation_history_fingerprint
         ON calculation_history (calculator_type, fingerprint)`,
      `CREATE INDEX idx_calculation_history_order
         ON calculation_history (calculator_type, pinned DESC, calculated_at DESC)`,
    ],
  },
  {
    version: 5,
    name: 'create_news_category_cache',
    // The News category selector, kept so it works offline. Replaced as a whole
    // after a successful fetch; `position` keeps the order WordPress sent.
    statements: [
      `CREATE TABLE news_category_cache (
         id INTEGER PRIMARY KEY NOT NULL,
         name TEXT NOT NULL,
         slug TEXT NOT NULL,
         parent INTEGER NOT NULL,
         count INTEGER NOT NULL,
         position INTEGER NOT NULL,
         cached_at INTEGER NOT NULL
       )`,
    ],
  },
];

export function latestVersion(migrations: Migration[] = MIGRATIONS): number {
  return migrations.length === 0
    ? 0
    : migrations[migrations.length - 1].version;
}

function assertContiguous(migrations: Migration[]): void {
  migrations.forEach((migration, index) => {
    if (migration.version !== index + 1) {
      throw new Error(
        `Migration "${migration.name}" has version ${
          migration.version
        }, expected ${index + 1}`,
      );
    }
  });
}

export async function getSchemaVersion(db: SqlDatabase): Promise<number> {
  const result = await db.executeAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  return result.rows._array[0]?.user_version ?? 0;
}

/**
 * Apply every pending migration. Each one runs in its own transaction together
 * with the version bump, so a failure leaves the last good version intact.
 * Returns the resulting schema version.
 */
export async function runMigrations(
  db: SqlDatabase,
  migrations: Migration[] = MIGRATIONS,
): Promise<number> {
  assertContiguous(migrations);
  const current = await getSchemaVersion(db);
  const latest = latestVersion(migrations);

  if (current > latest) {
    throw new Error(
      `Database schema version ${current} is newer than this app supports (${latest})`,
    );
  }

  for (const migration of migrations.filter(m => m.version > current)) {
    await db.transaction(async tx => {
      for (const statement of migration.statements) {
        await tx.executeAsync(statement);
      }
      // PRAGMA cannot take bound parameters; the version is a trusted integer.
      await tx.executeAsync(`PRAGMA user_version = ${migration.version}`);
    });
  }

  return latest;
}
