import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../test-utils/createTestDatabase';
import { makeWordPressArticle } from '../../test-utils/fakeWordPress';
import { mapWordPressArticle } from '../../features/news/article';
import type { NewsArticle } from '../../features/news/articleTypes';
import {
  BOOKMARK_SNAPSHOT_VERSION,
  createBookmarksRepository,
  createUnavailableBookmarksRepository,
} from '../bookmarksRepository';
import { MIGRATIONS, runMigrations } from '../migrations';
import { createPreferencesRepository } from '../preferencesRepository';
import type { SqlDatabase } from '../types';

const article = (
  id: number,
  options: Parameters<typeof makeWordPressArticle>[1] = {},
): NewsArticle => {
  const mapped = mapWordPressArticle(
    makeWordPressArticle(id, {
      contentHtml: `<p>Full text ${id}</p><ul><li>point</li></ul>`,
      categories: ['Politics'],
      ...options,
    }),
  );
  if (!mapped) {
    throw new Error('fixture did not map');
  }
  return mapped;
};

/** A "device": one raw SQLite file that can be opened again to simulate a restart. */
async function openDevice(raw = createRawTestDatabase(), now = () => 1000) {
  const db = createTestDatabase(raw);
  await runMigrations(db);
  return { raw, db, repository: createBookmarksRepository(db, now) };
}

describe('bookmarks storage (real SQLite)', () => {
  it('saves a complete, self-contained snapshot and reads it back', async () => {
    const { repository } = await openDevice(undefined, () => 5000);
    const saved = article(11, { author: 'रवि यादव', title: 'शीर्षक' });

    const result = await repository.add(saved);
    expect(result).toEqual({ article: saved, savedAt: 5000 });
    expect(await repository.get(11)).toEqual({ article: saved, savedAt: 5000 });
    // Everything needed to render the article offline is in the snapshot.
    const stored = (await repository.get(11))?.article;
    expect(stored?.blocks.map(block => block.type)).toEqual([
      'paragraph',
      'list',
    ]);
    expect(stored?.imageUrl).toBe(saved.imageUrl);
    expect(stored?.author).toBe('रवि यादव');
    expect(stored?.categories).toEqual(['Politics']);
  });

  it('returns null for an article that is not bookmarked', async () => {
    const { repository } = await openDevice();
    expect(await repository.get(404)).toBeNull();
    expect(await repository.loadIds()).toEqual([]);
  });

  it('lists IDs most recently saved first', async () => {
    let time = 0;
    const { repository } = await openDevice(undefined, () => ++time);
    await repository.add(article(1));
    await repository.add(article(2));
    await repository.add(article(3));
    expect(await repository.loadIds()).toEqual([3, 2, 1]);
  });

  it('saving again refreshes the snapshot but keeps the ORIGINAL saved time', async () => {
    let time = 100;
    const { repository } = await openDevice(undefined, () => (time += 100));
    await repository.add(article(7, { title: 'Old title' }));
    const again = await repository.add(article(7, { title: 'New title' }));

    expect(again.savedAt).toBe(200);
    expect(again.article.title).toBe('New title');
    expect((await repository.get(7))?.savedAt).toBe(200);
    expect(await repository.loadIds()).toEqual([7]);
  });

  it('removes only the chosen bookmark', async () => {
    const { repository } = await openDevice();
    await repository.add(article(1));
    await repository.add(article(2));
    await repository.add(article(3));

    await repository.remove(2);
    expect(await repository.get(2)).toBeNull();
    expect((await repository.loadIds()).sort()).toEqual([1, 3]);
    expect((await repository.get(1))?.article.id).toBe(1);
    expect((await repository.get(3))?.article.id).toBe(3);
  });

  it('removing an article that is not bookmarked is harmless', async () => {
    const { repository } = await openDevice();
    await repository.add(article(1));
    await expect(repository.remove(999)).resolves.toBeUndefined();
    expect(await repository.loadIds()).toEqual([1]);
  });

  it('keeps bookmarks after the app restarts', async () => {
    const first = await openDevice(undefined, () => 42);
    await first.repository.add(article(5, { title: 'Survives restart' }));
    await first.repository.add(article(6));
    await first.repository.remove(6);

    // A new connection to the same file, as after closing and reopening the app.
    const second = await openDevice(first.raw);
    expect(await second.repository.loadIds()).toEqual([5]);
    expect(await second.repository.get(5)).toMatchObject({
      savedAt: 42,
      article: { id: 5, title: 'Survives restart' },
    });
    expect(await second.repository.get(6)).toBeNull();
  });

  it('round-trips an article with every optional field missing', async () => {
    const { repository } = await openDevice();
    const bare: NewsArticle = {
      id: 9,
      title: '',
      date: '',
      link: '',
      author: null,
      sourceName: null,
      sourceUrl: null,
      categories: [],
      imageUrl: null,
      imageAlt: '',
      blocks: [],
      isProtected: false,
    };
    await repository.add(bare);
    expect((await repository.get(9))?.article).toEqual(bare);
  });

  describe('list (for the Saved News screen)', () => {
    it('lists every saved article newest first, with its full snapshot', async () => {
      let time = 0;
      const { repository } = await openDevice(undefined, () => ++time);
      const first = article(1, { title: 'One' });
      const second = article(2, { title: 'Two', author: null });
      await repository.add(first);
      await repository.add(second);

      expect(await repository.list()).toEqual([
        { articleId: 2, title: 'Two', savedAt: 2, article: second },
        { articleId: 1, title: 'One', savedAt: 1, article: first },
      ]);
    });

    it('is empty when nothing is saved, and loses an article once it is removed', async () => {
      const { repository } = await openDevice();
      expect(await repository.list()).toEqual([]);
      await repository.add(article(1));
      await repository.remove(1);
      expect(await repository.list()).toEqual([]);
    });

    it('still lists a row whose snapshot is damaged, using its stored title', async () => {
      const { db, repository } = await openDevice();
      await db.executeAsync(
        'INSERT INTO article_bookmarks (article_id, title, snapshot_version, snapshot, saved_at) VALUES (?, ?, ?, ?, ?)',
        [3, 'Damaged one', BOOKMARK_SNAPSHOT_VERSION, 'not json{', 7],
      );
      expect(await repository.list()).toEqual([
        { articleId: 3, title: 'Damaged one', savedAt: 7, article: null },
      ]);
    });

    it('survives a restart and works after the cache is dropped', async () => {
      const first = await openDevice(undefined, () => 9);
      await first.repository.add(article(4, { title: 'Offline copy' }));
      await first.db.executeAsync('CREATE TABLE news_cache (id INTEGER)');
      await first.db.executeAsync('DROP TABLE news_cache');

      const second = await openDevice(first.raw);
      const [entry] = await second.repository.list();
      expect(entry).toMatchObject({ articleId: 4, savedAt: 9 });
      expect(entry.article?.title).toBe('Offline copy');
      expect(entry.article?.blocks.length).toBeGreaterThan(0);
    });
  });

  describe('separate from the news cache', () => {
    it('has no link to any other table (no foreign key, no trigger)', async () => {
      const { db } = await openDevice();
      const keys = await db.executeAsync(
        'PRAGMA foreign_key_list(article_bookmarks)',
      );
      expect(keys.rows._array).toEqual([]);
      const triggers = await db.executeAsync(
        "SELECT name FROM sqlite_master WHERE type = 'trigger'",
      );
      expect(triggers.rows._array).toEqual([]);
    });

    // There is no news cache yet (a later issue). This stands in for one: a table
    // that automatic cleanup empties or drops entirely.
    it('keeps bookmarks, and their offline snapshot, when a cache table is cleared or dropped', async () => {
      const { db, repository } = await openDevice();
      await db.executeAsync(
        'CREATE TABLE news_cache (article_id INTEGER PRIMARY KEY, body TEXT, cached_at INTEGER)',
      );
      await db.executeAsync(
        "INSERT INTO news_cache VALUES (1, 'cached', 1), (2, 'cached', 2)",
      );
      await repository.add(article(1, { title: 'Saved and cached' }));
      await repository.add(article(50, { title: 'Saved only' }));

      await db.executeAsync('DELETE FROM news_cache');
      expect((await repository.loadIds()).sort((a, b) => a - b)).toEqual([
        1, 50,
      ]);
      expect((await repository.get(1))?.article.blocks.length).toBeGreaterThan(
        0,
      );

      await db.executeAsync('DROP TABLE news_cache');
      expect((await repository.get(50))?.article.title).toBe('Saved only');
      expect((await repository.get(1))?.article.title).toBe('Saved and cached');
    });
  });

  describe('damaged or outdated rows', () => {
    const insertRaw = async (
      db: SqlDatabase,
      id: number,
      snapshot: string,
      version = BOOKMARK_SNAPSHOT_VERSION,
    ) =>
      db.executeAsync(
        'INSERT INTO article_bookmarks (article_id, title, snapshot_version, snapshot, saved_at) VALUES (?, ?, ?, ?, ?)',
        [id, 't', version, snapshot, 1],
      );

    it('reads an unreadable snapshot as "no snapshot" instead of throwing', async () => {
      const { db, repository } = await openDevice();
      await insertRaw(db, 1, 'not json{');
      await insertRaw(db, 2, JSON.stringify({ id: 2, blocks: 'nope' }));
      await insertRaw(
        db,
        3,
        JSON.stringify({ id: 3, blocks: [{ type: 'weird' }] }),
      );
      await insertRaw(db, 4, JSON.stringify(article(4)), 99);

      for (const id of [1, 2, 3, 4]) {
        expect(await repository.get(id)).toBeNull();
      }
      // They are still bookmarked (the user saved them) and saving again repairs them.
      expect((await repository.loadIds()).sort()).toEqual([1, 2, 3, 4]);
      await repository.add(article(1));
      expect((await repository.get(1))?.article.id).toBe(1);
    });

    it('fills missing optional fields of an older snapshot', async () => {
      const { db, repository } = await openDevice();
      await insertRaw(db, 8, JSON.stringify({ id: 8, blocks: [] }));
      expect((await repository.get(8))?.article).toEqual({
        id: 8,
        sourceName: null,
        sourceUrl: null,
        title: '',
        date: '',
        link: '',
        author: null,
        categories: [],
        imageUrl: null,
        imageAlt: '',
        blocks: [],
        isProtected: false,
      });
    });
  });

  describe('write ordering and failures', () => {
    it('applies quick successive changes in the order requested', async () => {
      const { repository } = await openDevice();
      await Promise.all([
        repository.add(article(1)),
        repository.remove(1),
        repository.add(article(1)),
        repository.remove(2),
      ]);
      expect(await repository.loadIds()).toEqual([1]);

      await Promise.all([
        repository.remove(1),
        repository.add(article(1)),
        repository.remove(1),
      ]);
      expect(await repository.loadIds()).toEqual([]);
    });

    it('reports a failed write, changes nothing, and keeps working afterwards', async () => {
      const { db } = await openDevice();
      let failNext = true;
      const flaky = {
        ...db,
        executeAsync: (
          query: string,
          params?: Parameters<SqlDatabase['executeAsync']>[1],
        ) => {
          if (failNext && query.startsWith('INSERT')) {
            failNext = false;
            return Promise.reject(new Error('disk full'));
          }
          return db.executeAsync(query, params);
        },
      } as unknown as SqlDatabase;
      const repository = createBookmarksRepository(flaky);

      await expect(repository.add(article(1))).rejects.toThrow('disk full');
      expect(await repository.loadIds()).toEqual([]);
      await expect(repository.add(article(1))).resolves.toMatchObject({
        article: { id: 1 },
      });
      expect(await repository.loadIds()).toEqual([1]);
    });

    it('an unavailable repository rejects every call with the original reason', async () => {
      const repository = createUnavailableBookmarksRepository(
        new Error('no db'),
      );
      await expect(repository.loadIds()).rejects.toThrow('no db');
      await expect(repository.list()).rejects.toThrow('no db');
      await expect(repository.get(1)).rejects.toThrow('no db');
      await expect(repository.add(article(1))).rejects.toThrow('no db');
      await expect(repository.remove(1)).rejects.toThrow('no db');
    });
  });
});

describe('migration 2 on an existing installation', () => {
  it('adds the bookmarks table and keeps the saved preferences', async () => {
    const raw = createRawTestDatabase();
    const db = createTestDatabase(raw);
    // An app that shipped with only migration 1 and saved a preference.
    await runMigrations(db, MIGRATIONS.slice(0, 1));
    await createPreferencesRepository(db).saveLanguage('np');

    await runMigrations(db);
    expect((await createPreferencesRepository(db).load()).language).toBe('np');
    expect(await createBookmarksRepository(db).loadIds()).toEqual([]);
  });
});
