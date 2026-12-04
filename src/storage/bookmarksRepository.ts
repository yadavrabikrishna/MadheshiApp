import { restoreSavedArticle } from '../features/news/article';
import type { NewsArticle } from '../features/news/articleTypes';
import type { SqlExecutor } from './types';

/** Version of the JSON stored in `snapshot`; bump it if the article shape changes. */
export const BOOKMARK_SNAPSHOT_VERSION = 1;

export interface BookmarkedArticle {
  /** The complete article as it was when saved, enough to render it offline. */
  article: NewsArticle;
  /** When it was FIRST bookmarked (ms since the epoch); saving again keeps it. */
  savedAt: number;
}

/** One saved row for the Saved News list; `article` is null when the snapshot is unreadable. */
export interface SavedArticleEntry {
  articleId: number;
  /** The title column, available even when the snapshot is damaged. */
  title: string;
  savedAt: number;
  article: NewsArticle | null;
}

/**
 * Durable storage for explicit article bookmarks. Redux owns the live state;
 * this only persists it. It is separate from any news cache: nothing here is
 * ever deleted except by `remove`.
 */
export interface BookmarksRepository {
  /** IDs of all bookmarked articles, most recently saved first. */
  loadIds(): Promise<number[]>;
  /** Every saved article, most recently saved first (unreadable snapshots included, with `article: null`). */
  list(): Promise<SavedArticleEntry[]>;
  /** The saved snapshot, or null when not bookmarked (or the record is unreadable). */
  get(articleId: number): Promise<BookmarkedArticle | null>;
  /**
   * Bookmark an article. Saving one that is already saved refreshes its snapshot
   * and keeps the original saved time.
   */
  add(article: NewsArticle): Promise<BookmarkedArticle>;
  /** Remove only this bookmark; removing one that is not saved is a no-op. */
  remove(articleId: number): Promise<void>;
}

type BookmarkRow = {
  snapshot_version: number;
  snapshot: string;
  saved_at: number;
};

function parseRow(row: BookmarkRow | undefined): BookmarkedArticle | null {
  if (!row || row.snapshot_version !== BOOKMARK_SNAPSHOT_VERSION) {
    return null;
  }
  try {
    const article = restoreSavedArticle(JSON.parse(row.snapshot));
    return article ? { article, savedAt: row.saved_at } : null;
  } catch {
    return null;
  }
}

export function createBookmarksRepository(
  db: SqlExecutor,
  now: () => number = Date.now,
): BookmarksRepository {
  // Writes run strictly one after another in the order requested, so a quick
  // save-then-remove can never finish out of order and leave the wrong state.
  let writeQueue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(write: () => Promise<T>): Promise<T> => {
    const result = writeQueue.then(write, write);
    writeQueue = result.catch(() => undefined);
    return result;
  };

  const read = async (articleId: number) => {
    const result = await db.executeAsync<BookmarkRow>(
      'SELECT snapshot_version, snapshot, saved_at FROM article_bookmarks WHERE article_id = ?',
      [articleId],
    );
    return parseRow(result.rows._array[0]);
  };

  return {
    async loadIds() {
      const result = await db.executeAsync<{ article_id: number }>(
        'SELECT article_id FROM article_bookmarks ORDER BY saved_at DESC, article_id DESC',
      );
      return result.rows._array.map(row => row.article_id);
    },

    async list() {
      const result = await db.executeAsync<
        BookmarkRow & { article_id: number; title: string }
      >(
        `SELECT article_id, title, snapshot_version, snapshot, saved_at
           FROM article_bookmarks ORDER BY saved_at DESC, article_id DESC`,
      );
      return result.rows._array.map(row => ({
        articleId: row.article_id,
        title: row.title,
        savedAt: row.saved_at,
        article: parseRow(row)?.article ?? null,
      }));
    },

    get: read,

    add(article) {
      return enqueue(async () => {
        const snapshot = JSON.stringify(article);
        await db.executeAsync(
          `INSERT INTO article_bookmarks
             (article_id, title, snapshot_version, snapshot, saved_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(article_id) DO UPDATE SET
             title = excluded.title,
             snapshot_version = excluded.snapshot_version,
             snapshot = excluded.snapshot`,
          [
            article.id,
            article.title,
            BOOKMARK_SNAPSHOT_VERSION,
            snapshot,
            now(),
          ],
        );
        const saved = await read(article.id);
        if (!saved) {
          throw new Error('The bookmark could not be read back after saving');
        }
        return saved;
      });
    },

    remove(articleId) {
      return enqueue(async () => {
        await db.executeAsync(
          'DELETE FROM article_bookmarks WHERE article_id = ?',
          [articleId],
        );
      });
    },
  };
}

/**
 * Stand-in used when the database cannot be opened: nothing is saved and every
 * call reports the original failure, so the UI can say bookmarks are unavailable.
 */
export function createUnavailableBookmarksRepository(
  cause: unknown,
): BookmarksRepository {
  const message =
    cause instanceof Error ? cause.message : 'Storage unavailable';
  const fail = () => Promise.reject(new Error(message));
  return { loadIds: fail, list: fail, get: fail, add: fail, remove: fail };
}
