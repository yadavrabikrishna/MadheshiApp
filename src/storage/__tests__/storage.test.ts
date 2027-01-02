import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../test-utils/createTestDatabase';
import {
  getSchemaVersion,
  latestVersion,
  MIGRATIONS,
  runMigrations,
  type Migration,
} from '../migrations';
import { createPreferencesRepository } from '../preferencesRepository';
import type { SqlDatabase } from '../types';

const NOTHING_SAVED = {
  theme: null,
  language: null,
  showThemeShortcut: null,
  showLanguageShortcut: null,
  showBookmarksShortcut: null,
  startupScreen: null,
  toolsLayout: null,
};

async function tableNames(db: SqlDatabase): Promise<string[]> {
  const result = await db.executeAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  return result.rows._array.map(row => row.name);
}

describe('migrations', () => {
  it('creates the preferences, bookmarks, news cache and history tables on a fresh database', async () => {
    const db = createTestDatabase();
    expect(await getSchemaVersion(db)).toBe(0);

    expect(await runMigrations(db)).toBe(latestVersion(MIGRATIONS));
    expect(await getSchemaVersion(db)).toBe(latestVersion(MIGRATIONS));
    expect(await tableNames(db)).toEqual([
      'article_bookmarks',
      'calculation_history',
      'news_article_cache',
      'news_category_cache',
      'news_feed_cache',
      'preferences',
    ]);
  });

  it('is safe to run repeatedly', async () => {
    const db = createTestDatabase();
    await runMigrations(db);
    await runMigrations(db);
    expect(await getSchemaVersion(db)).toBe(latestVersion(MIGRATIONS));
  });

  it('refuses a database newer than the app', async () => {
    const db = createTestDatabase();
    await runMigrations(db);
    await db.executeAsync('PRAGMA user_version = 99');
    await expect(runMigrations(db)).rejects.toThrow(/newer than this app/);
  });

  it('rejects non-contiguous migration versions', async () => {
    const bad: Migration[] = [
      { version: 1, name: 'a', statements: ['CREATE TABLE a (id INTEGER)'] },
      { version: 3, name: 'c', statements: ['CREATE TABLE c (id INTEGER)'] },
    ];
    await expect(runMigrations(createTestDatabase(), bad)).rejects.toThrow(
      /expected 2/,
    );
  });

  it('rolls a failing migration back completely and keeps the last good version', async () => {
    const db = createTestDatabase();
    const good: Migration = {
      version: 1,
      name: 'a',
      statements: ['CREATE TABLE a (id INTEGER)'],
    };
    const failing: Migration = {
      version: 2,
      name: 'b',
      // The first statement succeeds and the second fails: nothing of v2 may remain.
      statements: ['CREATE TABLE b (id INTEGER)', 'THIS IS NOT SQL'],
    };
    await runMigrations(db, [good]);
    await expect(runMigrations(db, [good, failing])).rejects.toThrow();
    expect(await getSchemaVersion(db)).toBe(1);
    expect(await tableNames(db)).toEqual(['a']);
  });

  it('applies only pending migrations and keeps existing data', async () => {
    const db = createTestDatabase();
    const first: Migration = {
      version: 1,
      name: 'a',
      statements: ['CREATE TABLE a (id INTEGER)'],
    };
    const second: Migration = {
      version: 2,
      name: 'b',
      statements: ['CREATE TABLE b (id INTEGER)'],
    };
    await runMigrations(db, [first]);
    await db.executeAsync('INSERT INTO a (id) VALUES (1)');
    await runMigrations(db, [first, second]);

    expect(await getSchemaVersion(db)).toBe(2);
    const rows = await db.executeAsync<{ id: number }>('SELECT id FROM a');
    expect(rows.rows._array).toEqual([{ id: 1 }]);
  });
});

describe('preferences repository', () => {
  async function setup() {
    const db = createTestDatabase();
    await runMigrations(db);
    return { db, repository: createPreferencesRepository(db) };
  }

  it('returns nulls before anything is saved', async () => {
    const { repository } = await setup();
    expect(await repository.load()).toEqual(NOTHING_SAVED);
  });

  it('saves and overwrites theme and language', async () => {
    const { repository } = await setup();
    await repository.saveTheme('dark');
    await repository.saveLanguage('np');
    expect(await repository.load()).toEqual({
      ...NOTHING_SAVED,
      theme: 'dark',
      language: 'np',
    });

    await repository.saveTheme('light');
    await repository.saveLanguage('en');
    expect(await repository.load()).toEqual({
      ...NOTHING_SAVED,
      theme: 'light',
      language: 'en',
    });
  });

  it('keeps a single row per preference and records the save time', async () => {
    const db = createTestDatabase();
    await runMigrations(db);
    const repository = createPreferencesRepository(db, () => 1234);
    await repository.saveTheme('dark');
    await repository.saveTheme('light');

    const rows = await db.executeAsync<{ key: string; updated_at: number }>(
      'SELECT key, updated_at FROM preferences',
    );
    expect(rows.rows._array).toEqual([{ key: 'theme', updated_at: 1234 }]);
  });

  it('ignores unknown stored values, including the retired code "ne"', async () => {
    const { db, repository } = await setup();
    await db.executeAsync(
      "INSERT INTO preferences (key, value, updated_at) VALUES ('language', 'ne', 0), ('theme', 'sepia', 0)",
    );
    expect(await repository.load()).toEqual(NOTHING_SAVED);
  });

  it('applies writes in the order they were requested, even if an older one is slow', async () => {
    const real = createTestDatabase();
    await runMigrations(real);

    // Hold back the FIRST write so it would finish after the newer one.
    let releaseFirst: () => void = () => {};
    const firstStarted = new Promise<void>(resolve => {
      releaseFirst = resolve;
    });
    let writes = 0;
    const slowFirstWrite: SqlDatabase = {
      ...real,
      executeAsync: async (query, params) => {
        if (query.includes('INSERT INTO preferences') && writes++ === 0) {
          await firstStarted;
        }
        return real.executeAsync(query, params);
      },
    };
    const repository = createPreferencesRepository(slowFirstWrite);

    const older = repository.saveTheme('dark');
    const newer = repository.saveTheme('light'); // selected last: must win
    releaseFirst();
    await Promise.all([older, newer]);

    expect(await createPreferencesRepository(real).load()).toEqual({
      ...NOTHING_SAVED,
      theme: 'light',
    });
  });

  it('keeps writing after a failed write', async () => {
    const real = createTestDatabase();
    await runMigrations(real);
    let failNext = true;
    const flaky: SqlDatabase = {
      ...real,
      executeAsync: async (query, params) => {
        if (query.includes('INSERT INTO preferences') && failNext) {
          failNext = false;
          throw new Error('disk full');
        }
        return real.executeAsync(query, params);
      },
    };
    const repository = createPreferencesRepository(flaky);

    await expect(repository.saveTheme('dark')).rejects.toThrow('disk full');
    await repository.saveTheme('light');
    expect((await repository.load()).theme).toBe('light');
  });

  it('saves header shortcut visibility, including hidden (false)', async () => {
    const { repository } = await setup();
    await repository.saveShowThemeShortcut(false);
    await repository.saveShowLanguageShortcut(true);
    expect(await repository.load()).toEqual({
      ...NOTHING_SAVED,
      showThemeShortcut: false,
      showLanguageShortcut: true,
    });

    await repository.saveShowThemeShortcut(true);
    await repository.saveShowLanguageShortcut(false);
    expect(await repository.load()).toMatchObject({
      showThemeShortcut: true,
      showLanguageShortcut: false,
    });
  });

  it('saves the bookmarks icon visibility (hidden too) and restores it after a restart', async () => {
    const file = createRawTestDatabase();
    const firstRun = createTestDatabase(file);
    await runMigrations(firstRun);
    const first = createPreferencesRepository(firstRun);
    expect((await first.load()).showBookmarksShortcut).toBeNull();
    await first.saveShowBookmarksShortcut(false);

    const secondRun = createTestDatabase(file);
    await runMigrations(secondRun);
    const second = createPreferencesRepository(secondRun);
    expect(await second.load()).toEqual({
      ...NOTHING_SAVED,
      showBookmarksShortcut: false,
    });
    await second.saveShowBookmarksShortcut(true);
    expect((await second.load()).showBookmarksShortcut).toBe(true);
  });

  it('ignores a stored shortcut value that is not "true" or "false"', async () => {
    const { db, repository } = await setup();
    await db.executeAsync(
      "INSERT INTO preferences (key, value, updated_at) VALUES ('showThemeShortcut', 'maybe', 0), ('showLanguageShortcut', '1', 0)",
    );
    expect(await repository.load()).toEqual(NOTHING_SAVED);
  });

  it('restores hidden shortcuts after an app restart', async () => {
    const file = createRawTestDatabase();
    const firstRun = createTestDatabase(file);
    await runMigrations(firstRun);
    const repository = createPreferencesRepository(firstRun);
    await repository.saveShowThemeShortcut(false);
    await repository.saveShowLanguageShortcut(false);

    const secondRun = createTestDatabase(file);
    await runMigrations(secondRun);
    expect(await createPreferencesRepository(secondRun).load()).toMatchObject({
      showThemeShortcut: false,
      showLanguageShortcut: false,
    });
  });

  it('saves the startup screen (one row, overwritten) and restores it after a restart', async () => {
    const file = createRawTestDatabase();
    const first = createTestDatabase(file);
    await runMigrations(first);
    const repository = createPreferencesRepository(first);
    await repository.saveStartupScreen('News');
    await repository.saveStartupScreen('Calculator');
    const rows = await first.executeAsync<{ n: number }>(
      "SELECT COUNT(*) AS n FROM preferences WHERE key = 'startupScreen'",
    );
    expect(rows.rows._array[0].n).toBe(1);

    const second = createTestDatabase(file);
    await runMigrations(second);
    expect(await createPreferencesRepository(second).load()).toEqual({
      ...NOTHING_SAVED,
      startupScreen: 'Calculator',
    });
  });

  it('saves the Tools layout and ignores an unknown stored value', async () => {
    const { db, repository } = await setup();
    await repository.saveToolsLayout('grid');
    expect((await repository.load()).toolsLayout).toBe('grid');

    await db.executeAsync(
      "UPDATE preferences SET value = 'table' WHERE key = 'toolsLayout'",
    );
    expect((await repository.load()).toolsLayout).toBeNull();
  });

  it.each(['Settings', 'SavedArticles', 'home', '', '{}', 'null'])(
    'treats the stored startup screen %p as never saved (Home applies)',
    async value => {
      const { db, repository } = await setup();
      await db.executeAsync(
        "INSERT INTO preferences (key, value, updated_at) VALUES ('startupScreen', ?, 0)",
        [value],
      );
      expect((await repository.load()).startupScreen).toBeNull();
    },
  );

  it('survives an app restart (same database file, new connection)', async () => {
    const file = createRawTestDatabase();

    const firstRun = createTestDatabase(file);
    await runMigrations(firstRun);
    await createPreferencesRepository(firstRun).saveLanguage('np');
    await createPreferencesRepository(firstRun).saveTheme('dark');

    const secondRun = createTestDatabase(file);
    await runMigrations(secondRun);
    expect(await createPreferencesRepository(secondRun).load()).toEqual({
      ...NOTHING_SAVED,
      theme: 'dark',
      language: 'np',
    });
  });
});
