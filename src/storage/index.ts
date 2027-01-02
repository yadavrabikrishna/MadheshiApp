import { openDatabase } from './database';
import {
  createBookmarksRepository,
  type BookmarksRepository,
} from './bookmarksRepository';
import {
  createHistoryRepository,
  type HistoryRepository,
} from './historyRepository';
import { runMigrations } from './migrations';
import {
  createNewsCacheRepository,
  type NewsCacheRepository,
} from './newsCacheRepository';
import {
  createPreferencesRepository,
  type PreferencesRepository,
} from './preferencesRepository';

export interface AppStorage {
  preferences: PreferencesRepository;
  bookmarks: BookmarksRepository;
  newsCache: NewsCacheRepository;
  history: HistoryRepository;
}

let storagePromise: Promise<AppStorage> | null = null;

/**
 * Open the database ONCE, migrate it, and build every repository on that single
 * connection. Repeated calls share one result; a failure is not cached, so the
 * next call retries.
 */
export function initializeStorage(): Promise<AppStorage> {
  if (storagePromise === null) {
    const pending = (async () => {
      const db = openDatabase();
      await runMigrations(db);
      return {
        preferences: createPreferencesRepository(db),
        bookmarks: createBookmarksRepository(db),
        newsCache: createNewsCacheRepository(db),
        history: createHistoryRepository(db),
      };
    })();
    pending.catch(() => {
      if (storagePromise === pending) {
        storagePromise = null;
      }
    });
    storagePromise = pending;
  }
  return storagePromise;
}

/** The preferences repository, on the shared connection. Call at app start. */
export async function initializePreferencesStorage(): Promise<PreferencesRepository> {
  return (await initializeStorage()).preferences;
}

/** The news cache repository, on the same shared connection. */
export async function initializeNewsCacheStorage(): Promise<NewsCacheRepository> {
  return (await initializeStorage()).newsCache;
}

/** The bookmarks repository, on the same shared connection. */
export async function initializeBookmarksStorage(): Promise<BookmarksRepository> {
  return (await initializeStorage()).bookmarks;
}

/** The calculation history repository, on the same shared connection. */
export async function initializeHistoryStorage(): Promise<HistoryRepository> {
  return (await initializeStorage()).history;
}

export {
  HISTORY_SNAPSHOT_VERSION,
  createUnavailableHistoryRepository,
} from './historyRepository';
export type { HistoryRepository } from './historyRepository';
export {
  BOOKMARK_SNAPSHOT_VERSION,
  createUnavailableBookmarksRepository,
} from './bookmarksRepository';
export {
  createUnavailableNewsCacheRepository,
  NEWS_ARTICLE_CACHE_LIMIT,
  NEWS_FEED_CACHE_LIMIT,
} from './newsCacheRepository';
export type { NewsCacheRepository } from './newsCacheRepository';
export type {
  BookmarkedArticle,
  BookmarksRepository,
  SavedArticleEntry,
} from './bookmarksRepository';
export type {
  PreferencesRepository,
  StoredCalculators,
  StoredInterestRateConfigs,
  StoredPreferences,
} from './preferencesRepository';
export type { SqlDatabase, SqlExecutor } from './types';

/**
 * Stand-in used when the database cannot be opened. The app still starts (with
 * default preferences); loading and saving report the original failure, so the
 * UI can tell the user that nothing is being persisted.
 */
export function createUnavailablePreferencesRepository(
  cause: unknown,
): PreferencesRepository {
  const message =
    cause instanceof Error ? cause.message : 'Storage unavailable';
  const fail = () => Promise.reject(new Error(message));
  return {
    load: fail,
    saveTheme: fail,
    saveLanguage: fail,
    saveShowThemeShortcut: fail,
    saveShowLanguageShortcut: fail,
    saveShowBookmarksShortcut: fail,
    saveStartupScreen: fail,
    saveToolsLayout: fail,
    loadCalculators: fail,
    saveCalculatorSettings: fail,
    saveActiveCalculator: fail,
    loadInterestRateConfigs: fail,
    saveInterestRateConfig: fail,
    loadUpdateState: fail,
    saveUpdateState: fail,
    loadReviewState: fail,
    saveReviewState: fail,
  };
}
