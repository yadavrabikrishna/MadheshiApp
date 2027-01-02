import type { NewsCacheState } from './newsCacheSlice';

type WithNewsCache = { newsCache: NewsCacheState };

export const selectCachedFeed = (state: WithNewsCache) => state.newsCache.posts;
export const selectCachedFeedStatus = (state: WithNewsCache) =>
  state.newsCache.status;
export const selectCachedCategories = (state: WithNewsCache) =>
  state.newsCache.categories;
export const selectCachedCategoriesStatus = (state: WithNewsCache) =>
  state.newsCache.categoriesStatus;
