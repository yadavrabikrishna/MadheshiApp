import type { NewsCategory } from '../../features/news/newsTypes';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../test-utils/createTestDatabase';
import { MIGRATIONS, latestVersion, runMigrations } from '../migrations';
import { createNewsCacheRepository } from '../newsCacheRepository';

const category = (id: number, name = `Category ${id}`): NewsCategory => ({
  id,
  name,
  slug: `category-${id}`,
  parent: 0,
  count: 20,
});

async function open(file = createRawTestDatabase()) {
  const db = createTestDatabase(file);
  await runMigrations(db);
  return { file, db, cache: createNewsCacheRepository(db, () => 1234) };
}

it('stores categories with their sync time, in order, across restarts', async () => {
  const first = await open();
  await first.cache.replaceCategories([category(7, 'मधेश'), category(2)]);

  const again = await open(first.file);
  expect(await again.cache.loadCategories()).toEqual([
    category(7, 'मधेश'),
    category(2),
  ]);
  const rows = await again.db.executeAsync<{ cached_at: number }>(
    'SELECT cached_at FROM news_category_cache',
  );
  expect(rows.rows._array.map(row => row.cached_at)).toEqual([1234, 1234]);
});

it('replaces the whole list on the next sync', async () => {
  const { cache } = await open();
  await cache.replaceCategories([category(1), category(2)]);
  await cache.replaceCategories([category(3)]);
  expect(await cache.loadCategories()).toEqual([category(3)]);
});

it('keeps the old list when a write fails part way', async () => {
  const { cache } = await open();
  await cache.replaceCategories([category(1)]);
  const broken = { ...category(2), name: null as unknown as string };
  await expect(
    cache.replaceCategories([category(3), broken]),
  ).rejects.toThrow();
  expect(await cache.loadCategories()).toEqual([category(1)]);
});

it('upgrades an installed database without losing data', async () => {
  const file = createRawTestDatabase();
  const db = createTestDatabase(file);
  await runMigrations(db, MIGRATIONS.slice(0, 4));
  // A feed row as the previous app version wrote it: no category IDs.
  const legacy = {
    id: 1,
    title: 'Saved before the update',
    excerpt: '',
    date: '',
    link: '',
    imageUrl: null,
    categories: ['Politics'],
  };
  await db.executeAsync(
    `INSERT INTO news_feed_cache (post_id, position, snapshot, cached_at)
     VALUES (1, 0, ?, 1)`,
    [JSON.stringify(legacy)],
  );
  await db.executeAsync(
    `INSERT INTO preferences (key, value, updated_at) VALUES ('theme', 'dark', 1)`,
  );

  await db.executeAsync(
    `INSERT INTO article_bookmarks
       (article_id, title, snapshot_version, snapshot, saved_at)
     VALUES (7, 'Saved', 1, '{"id":7,"blocks":[]}', 1)`,
  );
  await db.executeAsync(
    `INSERT INTO calculation_history
       (id, calculator_type, fingerprint, snapshot_version, payload, result,
        calculated_at, created_at, updated_at)
     VALUES ('a', 'simple', 'f', 1, '{}', '{}', 1, 1, 1)`,
  );
  const rows = async () =>
    Promise.all(
      ['article_bookmarks', 'calculation_history'].map(
        async table =>
          (await db.executeAsync(`SELECT * FROM ${table}`)).rows._array,
      ),
    );
  const before = await rows();

  expect(await runMigrations(db)).toBe(latestVersion());
  // Running again changes nothing.
  expect(await runMigrations(db)).toBe(latestVersion());
  expect(await rows()).toEqual(before);

  const cache = createNewsCacheRepository(db);
  expect(await cache.loadFeed()).toMatchObject([
    { id: 1, categories: ['Politics'], categoryIds: [] },
  ]);
  expect(await cache.loadCategories()).toEqual([]);
  const kept = await db.executeAsync('SELECT value FROM preferences');
  expect(kept.rows._array).toEqual([{ value: 'dark' }]);
});

it('keeps category IDs on cached posts', async () => {
  const { cache } = await open();
  await cache.replaceFeed([
    {
      id: 1,
      title: 't',
      excerpt: '',
      date: '',
      link: '',
      imageUrl: null,
      categories: ['Politics'],
      categoryIds: [5, 9],
      author: null,
      sourceName: null,
      sourceUrl: null,
    },
  ]);
  expect((await cache.loadFeed())[0].categoryIds).toEqual([5, 9]);
});
