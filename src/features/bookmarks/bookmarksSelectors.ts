import type { BookmarksState } from './bookmarksSlice';

// Selectors take the slice's parent shape to avoid a circular import with the store.
type WithBookmarks = { bookmarks: BookmarksState };

export const selectIsBookmarked =
  (articleId: number) => (state: WithBookmarks) =>
    state.bookmarks.ids.includes(articleId);

/** A save or remove for this article is in progress. */
export const selectIsBookmarkPending =
  (articleId: number) => (state: WithBookmarks) =>
    state.bookmarks.pendingIds.includes(articleId);

/** The last save/remove for this article failed (`null` when it did not). */
export const selectBookmarkFailure =
  (articleId: number) => (state: WithBookmarks) =>
    state.bookmarks.failed[articleId] ?? null;

export const selectBookmarksLoadError = (state: WithBookmarks) =>
  state.bookmarks.loadError;

export const selectSavedArticles = (state: WithBookmarks) =>
  state.bookmarks.saved.items;

export const selectSavedArticlesStatus = (state: WithBookmarks) =>
  state.bookmarks.saved.status;
