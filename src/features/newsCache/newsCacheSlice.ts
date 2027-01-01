import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { parseArticleUrl } from '../articleLinks/parseArticleUrl';
import type { NewsArticle, NewsPost } from '../news';
import {
  createUnavailableNewsCacheRepository,
  type NewsCacheRepository,
} from '../../storage/newsCacheRepository';

export interface NewsCacheState {
  /** `idle` until the cached feed has been requested; `ready` once it was read (even if empty or unreadable). */
  status: 'idle' | 'loading' | 'ready';
  /** The feed posts last stored on this device, newest first. */
  posts: NewsPost[];
}

/** Optional so existing stores need no cache; then it simply stays empty. */
export interface NewsCacheThunkExtra {
  newsCacheRepository?: NewsCacheRepository;
}

type ThunkConfig = {
  state: { newsCache: NewsCacheState };
  extra: NewsCacheThunkExtra;
};

const repositoryOf = (extra: NewsCacheThunkExtra) =>
  extra.newsCacheRepository ??
  createUnavailableNewsCacheRepository(
    new Error('News cache is not available'),
  );

/**
 * Read the cached feed from SQLite. The cache is a best-effort convenience, so a
 * read failure just means "nothing cached": it is never shown as an error.
 */
export const loadCachedFeed = createAsyncThunk<NewsPost[], void, ThunkConfig>(
  'newsCache/loadFeed',
  async (_, { extra }) => {
    try {
      return await repositoryOf(extra).loadFeed();
    } catch {
      return [];
    }
  },
  { condition: (_, { getState }) => getState().newsCache.status === 'idle' },
);

/** Store a successfully fetched feed (best effort: a write failure is ignored). */
export const saveCachedFeed = createAsyncThunk<void, NewsPost[], ThunkConfig>(
  'newsCache/saveFeed',
  async (posts, { extra }) => {
    try {
      await repositoryOf(extra).replaceFeed(posts);
    } catch {
      // Not caching is harmless; the live feed is unaffected.
    }
  },
);

/** Store an article that was just fetched (best effort). */
export const saveCachedArticle = createAsyncThunk<
  void,
  NewsArticle,
  ThunkConfig
>('newsCache/saveArticle', async (article, { extra }) => {
  try {
    await repositoryOf(extra).putArticle(article);
  } catch {
    // Not caching is harmless.
  }
});

/** A cached article, or null when none is cached or it cannot be read. */
export const loadCachedArticle = createAsyncThunk<
  NewsArticle | null,
  number,
  ThunkConfig
>('newsCache/loadArticle', async (articleId, { extra }) => {
  try {
    return await repositoryOf(extra).getArticle(articleId);
  } catch {
    return null;
  }
});

/** The cached post ID for an article link's slug, or null. */
export const findCachedArticleId = createAsyncThunk<
  number | null,
  string,
  ThunkConfig
>('newsCache/findArticleId', async (slug, { extra }) => {
  try {
    return await repositoryOf(extra).findArticleId(
      link => parseArticleUrl(link)?.toLowerCase() === slug.toLowerCase(),
    );
  } catch {
    return null;
  }
});

const initialState: NewsCacheState = { status: 'idle', posts: [] };

const newsCacheSlice = createSlice({
  name: 'newsCache',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(loadCachedFeed.pending, state => {
        state.status = 'loading';
      })
      .addCase(loadCachedFeed.fulfilled, (state, action) => {
        state.status = 'ready';
        // A live feed saved meanwhile must not be replaced by an older read.
        if (state.posts.length === 0) {
          state.posts = action.payload;
        }
      })
      .addCase(saveCachedFeed.pending, (state, action) => {
        state.posts = action.meta.arg;
      });
  },
});

export const newsCacheReducer = newsCacheSlice.reducer;
