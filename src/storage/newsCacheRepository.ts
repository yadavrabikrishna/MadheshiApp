import { restoreSavedArticle } from '../features/news/article';
import type { NewsArticle } from '../features/news/articleTypes';
import type { NewsPost } from '../features/news/newsTypes';
import { validSourceUrl } from '../features/news/wordpress';
import type { SqlDatabase } from './types';

/** Version of the JSON stored for a cached article; bump it if the shape changes. */
export const NEWS_CACHE_SNAPSHOT_VERSION = 1;
/** Most feed posts kept for offline browsing (the newest ones loaded). */
export const NEWS_FEED_CACHE_LIMIT = 50;
/** Most opened articles kept for offline reading; the oldest are trimmed first. */
export const NEWS_ARTICLE_CACHE_LIMIT = 30;

/**
 * The evictable offline cache for News. Redux owns live state; this only
 * persists what was last fetched so the feed and recently opened articles can be
 * shown without a network. It is NOT where bookmarks live: nothing here reads or
 * writes `article_bookmarks`, and trimming this cache can never remove a bookmark.
 */
export interface NewsCacheRepository {
  /** The last cached feed posts, in feed order (unreadable rows are skipped). */
  loadFeed(): Promise<NewsPost[]>;
  /** Replace the cached feed with these posts (newest first, trimmed to the limit). */
  replaceFeed(posts: NewsPost[]): Promise<void>;
  /** A cached article, or null when it is not cached (or the record is unreadable). */
  getArticle(articleId: number): Promise<NewsArticle | null>;
  /** Cache an opened article, then trim the oldest beyond the limit. */
  putArticle(article: NewsArticle): Promise<void>;
  /**
   * The ID of the one cached post or article whose link matches, else null.
   * Used to open a website link while offline.
   */
  findArticleId(matches: (link: string) => boolean): Promise<number | null>;
}

/** The author and original source of a stored post, validated like a saved article's. */
function restoredByline(value: Record<string, unknown>) {
  const name =
    typeof value.sourceName === 'string' && value.sourceName.trim()
      ? value.sourceName
      : null;
  return {
    author:
      typeof value.author === 'string' && value.author ? value.author : null,
    sourceName: name,
    sourceUrl: name ? validSourceUrl(value.sourceUrl) : null,
  };
}

/** Rebuilds a post from stored JSON; null when it is not a usable post. */
function restorePost(raw: unknown): NewsPost | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const value = raw as Record<string, unknown>;
  if (
    typeof value.id !== 'number' ||
    !Number.isInteger(value.id) ||
    value.id <= 0 ||
    typeof value.title !== 'string' ||
    typeof value.date !== 'string'
  ) {
    return null;
  }
  return {
    id: value.id,
    title: value.title,
    excerpt: typeof value.excerpt === 'string' ? value.excerpt : '',
    date: value.date,
    link: typeof value.link === 'string' ? value.link : '',
    imageUrl: typeof value.imageUrl === 'string' ? value.imageUrl : null,
    // Rows cached before categories existed simply have none.
    categories: Array.isArray(value.categories)
      ? value.categories.filter(
          (name): name is string => typeof name === 'string' && name !== '',
        )
      : [],
    // Rows cached before the source and author were kept simply have none.
    ...restoredByline(value),
  };
}

export function createNewsCacheRepository(
  db: SqlDatabase,
  now: () => number = Date.now,
): NewsCacheRepository {
  // Writes run one after another in the order requested, so a slow older write
  // can never overwrite a newer one.
  let writeQueue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(write: () => Promise<T>): Promise<T> => {
    const result = writeQueue.then(write, write);
    writeQueue = result.catch(() => undefined);
    return result;
  };

  const repository: NewsCacheRepository = {
    async findArticleId(matches) {
      const ids = new Set<number>();
      for (const post of await repository.loadFeed()) {
        if (matches(post.link)) {
          ids.add(post.id);
        }
      }
      const result = await db.executeAsync<{ article_id: number }>(
        'SELECT article_id FROM news_article_cache',
      );
      for (const row of result.rows._array) {
        const article = await repository.getArticle(row.article_id);
        if (article && matches(article.link)) {
          ids.add(article.id);
        }
      }
      // Two different posts with one link is ambiguous: open neither.
      return ids.size === 1 ? [...ids][0] : null;
    },

    async loadFeed() {
      const result = await db.executeAsync<{ snapshot: string }>(
        'SELECT snapshot FROM news_feed_cache ORDER BY position ASC',
      );
      return result.rows._array.flatMap(row => {
        try {
          const post = restorePost(JSON.parse(row.snapshot));
          return post ? [post] : [];
        } catch {
          return [];
        }
      });
    },

    replaceFeed(posts) {
      return enqueue(async () => {
        const kept = posts.slice(0, NEWS_FEED_CACHE_LIMIT);
        const cachedAt = now();
        // One transaction: the old feed is never left half replaced.
        await db.transaction(async tx => {
          await tx.executeAsync('DELETE FROM news_feed_cache');
          for (const [position, post] of kept.entries()) {
            await tx.executeAsync(
              `INSERT OR REPLACE INTO news_feed_cache
                 (post_id, position, snapshot, cached_at)
               VALUES (?, ?, ?, ?)`,
              [post.id, position, JSON.stringify(post), cachedAt],
            );
          }
        });
      });
    },

    async getArticle(articleId) {
      const result = await db.executeAsync<{
        snapshot_version: number;
        snapshot: string;
      }>(
        'SELECT snapshot_version, snapshot FROM news_article_cache WHERE article_id = ?',
        [articleId],
      );
      const row = result.rows._array[0];
      if (!row || row.snapshot_version !== NEWS_CACHE_SNAPSHOT_VERSION) {
        return null;
      }
      try {
        return restoreSavedArticle(JSON.parse(row.snapshot));
      } catch {
        return null;
      }
    },

    putArticle(article) {
      return enqueue(async () => {
        await db.transaction(async tx => {
          await tx.executeAsync(
            `INSERT INTO news_article_cache
               (article_id, snapshot_version, snapshot, cached_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(article_id) DO UPDATE SET
               snapshot_version = excluded.snapshot_version,
               snapshot = excluded.snapshot,
               cached_at = excluded.cached_at`,
            [
              article.id,
              NEWS_CACHE_SNAPSHOT_VERSION,
              JSON.stringify(article),
              now(),
            ],
          );
          await tx.executeAsync(
            `DELETE FROM news_article_cache WHERE article_id NOT IN (
               SELECT article_id FROM news_article_cache
                ORDER BY cached_at DESC, article_id DESC LIMIT ?)`,
            [NEWS_ARTICLE_CACHE_LIMIT],
          );
        });
      });
    },
  };
  return repository;
}

/** Stand-in used when the database cannot be opened: nothing is cached, every call fails. */
export function createUnavailableNewsCacheRepository(
  cause: unknown,
): NewsCacheRepository {
  const message =
    cause instanceof Error ? cause.message : 'Storage unavailable';
  const fail = () => Promise.reject(new Error(message));
  return {
    loadFeed: fail,
    replaceFeed: fail,
    getArticle: fail,
    putArticle: fail,
    findArticleId: fail,
  };
}
