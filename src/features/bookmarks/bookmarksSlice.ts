import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import type { NewsArticle } from '../news';
import {
  createUnavailableBookmarksRepository,
  type BookmarksRepository,
} from '../../storage/bookmarksRepository';

export interface BookmarksState {
  /** IDs of the bookmarked articles, most recently saved first. */
  ids: number[];
  /** IDs with a save/remove in progress (the UI disables their button). */
  pendingIds: number[];
  /** The last save/remove that failed, per article; the saved state is unchanged. */
  failed: Record<number, 'save' | 'remove'>;
  /** Set when the saved bookmarks could not be read at startup. */
  loadError: string | null;
}

/** Optional so existing stores need no bookmarks storage; then saving reports a failure. */
export interface BookmarksThunkExtra {
  bookmarksRepository?: BookmarksRepository;
}

type ThunkConfig = {
  state: { bookmarks: BookmarksState };
  extra: BookmarksThunkExtra;
};

const repositoryOf = (extra: BookmarksThunkExtra) =>
  extra.bookmarksRepository ??
  createUnavailableBookmarksRepository(
    new Error('Bookmark storage is not available'),
  );

const initialState: BookmarksState = {
  ids: [],
  pendingIds: [],
  failed: {},
  loadError: null,
};

/** Load which articles are bookmarked. A failure is reported, not thrown. */
export const hydrateBookmarks = createAsyncThunk<
  { ids: number[]; loadError: string | null },
  void,
  ThunkConfig
>('bookmarks/hydrate', async (_, { extra }) => {
  try {
    return { ids: await repositoryOf(extra).loadIds(), loadError: null };
  } catch (error) {
    return {
      ids: [],
      loadError:
        error instanceof Error ? error.message : 'Unknown storage error',
    };
  }
});

const notPending = (id: number, { bookmarks }: { bookmarks: BookmarksState }) =>
  !bookmarks.pendingIds.includes(id);

/** Bookmark an article (its complete snapshot is saved). Ignored while one is in progress. */
export const addBookmark = createAsyncThunk<void, NewsArticle, ThunkConfig>(
  'bookmarks/add',
  async (article, { extra }) => {
    await repositoryOf(extra).add(article);
  },
  { condition: (article, { getState }) => notPending(article.id, getState()) },
);

/** Remove one bookmark. Ignored while a save/remove for it is in progress. */
export const removeBookmark = createAsyncThunk<void, number, ThunkConfig>(
  'bookmarks/remove',
  async (articleId, { extra }) => {
    await repositoryOf(extra).remove(articleId);
  },
  { condition: (articleId, { getState }) => notPending(articleId, getState()) },
);

const bookmarksSlice = createSlice({
  name: 'bookmarks',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(hydrateBookmarks.fulfilled, (state, action) => {
        state.ids = action.payload.ids;
        state.loadError = action.payload.loadError;
      })
      .addCase(addBookmark.pending, (state, action) => {
        const id = action.meta.arg.id;
        state.pendingIds.push(id);
        delete state.failed[id];
      })
      .addCase(addBookmark.fulfilled, (state, action) => {
        const id = action.meta.arg.id;
        state.pendingIds = state.pendingIds.filter(item => item !== id);
        state.ids = [id, ...state.ids.filter(item => item !== id)];
      })
      .addCase(addBookmark.rejected, (state, action) => {
        const id = action.meta.arg.id;
        state.pendingIds = state.pendingIds.filter(item => item !== id);
        state.failed[id] = 'save';
      })
      .addCase(removeBookmark.pending, (state, action) => {
        state.pendingIds.push(action.meta.arg);
        delete state.failed[action.meta.arg];
      })
      .addCase(removeBookmark.fulfilled, (state, action) => {
        const id = action.meta.arg;
        state.pendingIds = state.pendingIds.filter(item => item !== id);
        state.ids = state.ids.filter(item => item !== id);
      })
      .addCase(removeBookmark.rejected, (state, action) => {
        const id = action.meta.arg;
        state.pendingIds = state.pendingIds.filter(item => item !== id);
        state.failed[id] = 'remove';
      });
  },
});

export const bookmarksReducer = bookmarksSlice.reducer;
