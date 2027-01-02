import { mapWordPressArticle } from '../../features/news/article';
import type { NewsArticle } from '../../features/news/articleTypes';
import type { NewsPost } from '../../features/news/newsTypes';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../test-utils/createTestDatabase';
import { makeWordPressArticle } from '../../test-utils/fakeWordPress';
import { createBookmarksRepository } from '../bookmarksRepository';
import { MIGRATIONS, latestVersion, runMigrations } from '../migrations';
import {
  NEWS_ARTICLE_CACHE_LIMIT,
  NEWS_CACHE_SNAPSHOT_VERSION,
  NEWS_FEED_CACHE_LIMIT,
  createNewsCacheRepository,
  createUnavailableNewsCacheRepository,
} from '../newsCacheRepository';

const post = (id: number, title = `Post ${id}`): NewsPost => ({
  id,
  title,
  excerpt: `Excerpt ${id}`,
  date: '2026-11-20T09:30:00',
  link: `https://madheshi.com/post-${id}/`,
  imageUrl: id % 2 ? `https://example.test/${id}.jpg` : null,
  categories: id % 2 ? ['Politics'] : [],
  categoryIds: [],
  author: null,
  sourceName: null,
  sourceUrl: null,
});

const article = (id: number): NewsArticle => {
  const mapped = mapWordPressArticle(
    makeWordPressArticle(id, {
      title: `Article ${id}`,
      contentHtml: `<p>Full text ${id}</p><ul><li>point</li></ul>`,
    }),
  );
  if (!mapped) {
    throw new Error('fixture did not map');
  }
  return mapped;
};

async function openDevice(
  file = createRawTestDatabase(),
  now: () => number = Date.now,
) {
  const db = createTestDatabase(file);
  await runMigrations(db);
  return {
    file,
    db,
    cache: createNewsCacheRepository(db, now),
    bookmarks: createBookmarksRepository(db),
  };
}

describe('feed cache', () => {
  it('is empty on a fresh install', async () => {
    const { cache } = await openDevice();
    expect(await cache.loadFeed()).toEqual([]);
  });

  it('stores the feed and returns it in feed order', async () => {
    const { cache } = await openDevice();
    await cache.replaceFeed([post(3), post(1), post(2)]);
    expect((await cache.loadFeed()).map(p => p.id)).toEqual([3, 1, 2]);
    expect((await cache.loadFeed())[0]).toEqual(post(3));
  });

  it('a newer fetch replaces the old feed completely', async () => {
    const { cache } = await openDevice();
    await cache.replaceFeed([post(1), post(2)]);
    await cache.replaceFeed([post(9), post(2)]);
    expect((await cache.loadFeed()).map(p => p.id)).toEqual([9, 2]);
  });

  it('keeps only the newest posts up to the limit', async () => {
    const { cache } = await openDevice();
    const many = Array.from({ length: NEWS_FEED_CACHE_LIMIT + 5 }, (_, i) =>
      post(i + 1),
    );
    await cache.replaceFeed(many);
    const stored = await cache.loadFeed();
    expect(stored).toHaveLength(NEWS_FEED_CACHE_LIMIT);
    expect(stored[0].id).toBe(1);
  });

  it('stores categories, and reads rows cached before categories existed as having none', async () => {
    const { cache, file } = await openDevice();
    await cache.replaceFeed([post(1), post(2)]);
    expect((await cache.loadFeed())[0].categories).toEqual(['Politics']);

    file.exec(
      `UPDATE news_feed_cache SET snapshot = json_remove(snapshot, '$.categories') WHERE post_id = 1`,
    );
    expect((await cache.loadFeed())[0].categories).toEqual([]);
  });

  it('survives an app restart', async () => {
    const first = await openDevice();
    await first.cache.replaceFeed([post(5), post(4)]);
    const second = await openDevice(first.file);
    expect((await second.cache.loadFeed()).map(p => p.id)).toEqual([5, 4]);
  });

  it('skips damaged rows and keeps the readable ones', async () => {
    const { cache, file } = await openDevice();
    await cache.replaceFeed([post(1), post(2), post(3)]);
    file.exec(
      "UPDATE news_feed_cache SET snapshot = 'not json{' WHERE post_id = 2",
    );
    file.exec(
      'UPDATE news_feed_cache SET snapshot = \'{"id":"x"}\' WHERE post_id = 3',
    );
    expect((await cache.loadFeed()).map(p => p.id)).toEqual([1]);
  });

  it('writes in the order requested', async () => {
    const { cache } = await openDevice();
    const first = cache.replaceFeed([post(1)]);
    const second = cache.replaceFeed([post(2)]);
    await Promise.all([first, second]);
    expect((await cache.loadFeed()).map(p => p.id)).toEqual([2]);
  });
});

describe('article cache', () => {
  it('stores a full article for offline reading, and restores it after a restart', async () => {
    let time = 0;
    const first = await openDevice(undefined, () => ++time);
    await first.cache.putArticle(article(7));
    const second = await openDevice(first.file);
    expect(await second.cache.getArticle(7)).toEqual(article(7));
    expect(await second.cache.getArticle(8)).toBeNull();
  });

  it('refreshes an article that is cached again', async () => {
    const { cache } = await openDevice();
    await cache.putArticle(article(1));
    await cache.putArticle({ ...article(1), title: 'Edited' });
    expect((await cache.getArticle(1))?.title).toBe('Edited');
  });

  it('trims the OLDEST articles beyond the limit', async () => {
    let time = 0;
    const { cache } = await openDevice(undefined, () => ++time);
    for (let id = 1; id <= NEWS_ARTICLE_CACHE_LIMIT + 2; id += 1) {
      await cache.putArticle(article(id));
    }
    expect(await cache.getArticle(1)).toBeNull();
    expect(await cache.getArticle(2)).toBeNull();
    expect(await cache.getArticle(3)).not.toBeNull();
    expect(await cache.getArticle(NEWS_ARTICLE_CACHE_LIMIT + 2)).not.toBeNull();
  });

  it('treats a damaged or other-version snapshot as not cached', async () => {
    const { cache, file } = await openDevice();
    await cache.putArticle(article(1));
    await cache.putArticle(article(2));
    file.exec(
      "UPDATE news_article_cache SET snapshot = 'oops' WHERE article_id = 1",
    );
    file.exec(
      `UPDATE news_article_cache SET snapshot_version = ${
        NEWS_CACHE_SNAPSHOT_VERSION + 1
      } WHERE article_id = 2`,
    );
    expect(await cache.getArticle(1)).toBeNull();
    expect(await cache.getArticle(2)).toBeNull();
  });
});

describe('isolation from bookmarks', () => {
  it('replacing the feed, trimming articles or emptying the cache never removes a bookmark', async () => {
    let time = 0;
    const { cache, bookmarks, file } = await openDevice(
      undefined,
      () => ++time,
    );
    await bookmarks.add(article(1));
    await bookmarks.add(article(2));
    await cache.replaceFeed([post(1), post(2)]);
    await cache.putArticle(article(1));

    // Cache cleanup of every kind.
    await cache.replaceFeed([]);
    for (let id = 100; id < 100 + NEWS_ARTICLE_CACHE_LIMIT + 3; id += 1) {
      await cache.putArticle(article(id));
    }
    file.exec('DELETE FROM news_feed_cache');
    file.exec('DELETE FROM news_article_cache');

    expect(await cache.getArticle(1)).toBeNull();
    expect((await bookmarks.loadIds()).sort()).toEqual([1, 2]);
    expect((await bookmarks.get(1))?.article).toEqual(article(1));
  });

  it('removing a bookmark leaves the cached copy alone', async () => {
    const { cache, bookmarks } = await openDevice();
    await cache.putArticle(article(5));
    await bookmarks.add(article(5));
    await bookmarks.remove(5);
    expect(await cache.getArticle(5)).not.toBeNull();
  });

  it('the cache tables have no link to the bookmarks table', async () => {
    const { file } = await openDevice();
    const sql = (
      file
        .prepare(
          "SELECT sql FROM sqlite_master WHERE name IN ('news_feed_cache','news_article_cache')",
        )
        .all() as { sql: string }[]
    )
      .map(row => row.sql)
      .join('\n');
    expect(sql).not.toMatch(/REFERENCES|article_bookmarks/i);
    expect(
      file
        .prepare("SELECT name FROM sqlite_master WHERE type = 'trigger'")
        .all(),
    ).toEqual([]);
  });

  it('upgrading from schema version 2 adds the cache and keeps saved articles', async () => {
    const file = createRawTestDatabase();
    const db = createTestDatabase(file);
    await runMigrations(db, MIGRATIONS.slice(0, 2));
    await createBookmarksRepository(db).add(article(1));

    expect(await runMigrations(db)).toBe(latestVersion(MIGRATIONS));
    const upgraded = await openDevice(file);
    expect(await upgraded.bookmarks.loadIds()).toEqual([1]);
    expect(await upgraded.cache.loadFeed()).toEqual([]);
  });
});

describe('unavailable cache', () => {
  it('reports the original failure from every call', async () => {
    const cache = createUnavailableNewsCacheRepository(new Error('no db'));
    await expect(cache.loadFeed()).rejects.toThrow('no db');
    await expect(cache.replaceFeed([])).rejects.toThrow('no db');
    await expect(cache.getArticle(1)).rejects.toThrow('no db');
    await expect(cache.putArticle(article(1))).rejects.toThrow('no db');
  });
});
