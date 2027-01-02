import { restoreSavedArticle } from '../features/news/article';
import type { NewsArticle } from '../features/news/articleTypes';
import { mapWordPressCategory } from '../features/news/categories';
import type { NewsCategory, NewsPost } from '../features/news/newsTypes';
import { idList, validSourceUrl } from '../features/news/wordpress';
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
  /** The categories last stored, in WordPress order (unreadable rows are skipped). */
  loadCategories(): Promise<NewsCategory[]>;
  /** Replace the stored categories with a complete, freshly fetched list. */
  replaceCategories(categories: NewsCategory[]): Promise<void>;
  /** A cached article, or null when it is not cached (or the record is unreadable). */
  getArticle(articleId: number): Promise<NewsArticle | null>;
  /** Cache an opened article, then trim the oldest beyond the limit. */
  putArticle(article: NewsArticle): Promise<void>;
  /**
   * IDs of the cached full articles whose link matches. Feed posts are not
   * included: Article Detail cannot show one without the network.
   */
  findArticleIds(matches: (link: string) => boolean): Promise<number[]>;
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
    categoryIds: idList(value.categoryIds),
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
    async findArticleIds(matches) {
      const result = await db.executeAsync<{ article_id: number }>(
        'SELECT article_id FROM news_article_cache',
      );
      const ids: number[] = [];
      for (const row of result.rows._array) {
        const article = await repository.getArticle(row.article_id);
        if (article && matches(article.link)) {
          ids.push(article.id);
        }
      }
      return ids;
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

    async loadCategories() {
      const result = await db.executeAsync(
        `SELECT id, name, slug, parent, count
           FROM news_category_cache ORDER BY position ASC`,
      );
      return result.rows._array.flatMap(row => {
        const category = mapWordPressCategory(row);
        return category ? [category] : [];
      });
    },

    replaceCategories(categories) {
      return enqueue(async () => {
        const cachedAt = now();
        await db.transaction(async tx => {
          await tx.executeAsync('DELETE FROM news_category_cache');
          for (const [position, category] of categories.entries()) {
            await tx.executeAsync(
              `INSERT OR REPLACE INTO news_category_cache
                 (id, name, slug, parent, count, position, cached_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                category.id,
                category.name,
                category.slug,
                category.parent,
                category.count,
                position,
                cachedAt,
              ],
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
    loadCategories: fail,
    replaceCategories: fail,
    getArticle: fail,
    putArticle: fail,
    findArticleIds: fail,
  };
}
