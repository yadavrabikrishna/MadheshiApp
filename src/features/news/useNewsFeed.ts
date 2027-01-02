import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  loadCachedFeed,
  saveCachedFeed,
  selectCachedFeed,
  selectCachedFeedStatus,
} from '../newsCache';
import { NEWS_FEED_CACHE_LIMIT } from '../../storage/newsCacheRepository';
import { useAppDispatch, useAppSelector } from '../../store';

import { filterCachedPosts } from './categories';
import { getNewsErrorKind, useGetPostsInfiniteQuery } from './newsApi';
import type { NewsCategory, NewsErrorKind, NewsPost } from './newsTypes';

export interface NewsFeed {
  /** `loading`: first request; `error`: it failed and nothing is shown yet. */
  status: 'loading' | 'error' | 'empty' | 'ready';
  posts: NewsPost[];
  errorKind: NewsErrorKind;
  /**
   * The posts shown come from the copy saved on this device, because nothing was
   * fetched yet this session (still loading) or the request failed.
   */
  isFromCache: boolean;
  /** Cached posts are shown AND the last request failed (offline / server error). */
  cacheNotice: boolean;
  /**
   * A search or category is applied to the posts saved on this device, because
   * the server could not be reached.
   */
  isOfflineResults: boolean;
  /** A pull-to-refresh is running (not the first load, not loading more). */
  isRefreshing: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  /** Loading the next page failed; the posts already shown are kept. */
  loadMoreFailed: boolean;
  refresh: () => void;
  loadMore: () => void;
  /** Retry the failed first request, or the failed next page. */
  retry: () => void;
}

export interface NewsFeedOptions {
  /** Trimmed search text; '' for none. */
  search?: string;
  category?: NewsCategory | null;
}

/**
 * The News feed state for the UI, on top of the RTK Query infinite query.
 * Without options it is the latest news. With a search or category, WordPress
 * does the filtering; only after the server cannot be reached is the saved feed
 * filtered here, and no more requests are made until a refresh or retry.
 */
export function useNewsFeed({
  search = '',
  category = null,
}: NewsFeedOptions = {}): NewsFeed {
  const dispatch = useAppDispatch();
  const cachedPosts = useAppSelector(selectCachedFeed);
  const cacheStatus = useAppSelector(selectCachedFeedStatus);
  const categoryId = category?.id ?? null;
  const isFiltered = search !== '' || categoryId !== null;
  /** When the server was last found unreachable; null while it is not. */
  const [offlineSince, setOfflineSince] = useState<number | null>(null);
  const skip = isFiltered && offlineSince !== null;
  const query = useGetPostsInfiniteQuery(
    isFiltered ? { search, categoryId } : undefined,
    { skip },
  );
  const {
    // Only this filter's results, never the previous one's.
    currentData,
    fulfilledTimeStamp,
    error,
    isError,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = query;
  const data = skip ? undefined : currentData;

  const unreachable =
    !skip &&
    isError &&
    !isFetching &&
    data === undefined &&
    getNewsErrorKind(error) === 'network';
  useEffect(() => {
    if (unreachable) {
      // Keeps the first time: a new value on every render would loop forever.
      setOfflineSince(since => since ?? Date.now());
    } else if (
      offlineSince !== null &&
      data !== undefined &&
      (fulfilledTimeStamp ?? 0) > offlineSince
    ) {
      setOfflineSince(null);
    }
  }, [unreachable, offlineSince, data, fulfilledTimeStamp]);

  // A post can move between pages when new ones are published: show each ID once.
  const posts = useMemo(() => {
    const seen = new Set<number>();
    const unique: NewsPost[] = [];
    for (const page of data?.pages ?? []) {
      for (const post of page.posts) {
        if (!seen.has(post.id)) {
          seen.add(post.id);
          unique.push(post);
        }
      }
    }
    return unique;
  }, [data]);

  // Read what was last stored on this device (once per app run).
  useEffect(() => {
    dispatch(loadCachedFeed());
  }, [dispatch]);

  // Every successful fetch of the latest news refreshes the stored copy (best
  // effort). Search and category results never replace it.
  useEffect(() => {
    if (!isFiltered && posts.length > 0) {
      dispatch(saveCachedFeed(posts));
    }
  }, [dispatch, isFiltered, posts]);

  const isOfflineResults = isFiltered && (skip || unreachable);
  const offlinePosts = useMemo(
    () =>
      isOfflineResults
        ? filterCachedPosts(
            cachedPosts.slice(0, NEWS_FEED_CACHE_LIMIT),
            search,
            category,
          )
        : [],
    [isOfflineResults, cachedPosts, search, category],
  );

  const hasData = data !== undefined;
  const isFromCache = !isFiltered && !hasData && cachedPosts.length > 0;
  const requestFailed = isError && !isFetching;
  let status: NewsFeed['status'];
  if (isOfflineResults) {
    if (cacheStatus !== 'ready' && cachedPosts.length === 0) {
      status = 'loading';
    } else {
      status = offlinePosts.length === 0 ? 'empty' : 'ready';
    }
  } else if (hasData) {
    status = posts.length === 0 ? 'empty' : 'ready';
  } else if (isFromCache) {
    status = 'ready';
  } else if (requestFailed && cacheStatus === 'ready') {
    status = 'error';
  } else {
    // First request running, or it failed while the stored copy is still being read.
    status = 'loading';
  }

  // A skipped query cannot be refetched: asking the server again un-skips it.
  const refresh = useCallback(() => {
    if (skip) {
      setOfflineSince(null);
    } else {
      refetch();
    }
  }, [skip, refetch]);

  const loadMore = useCallback(() => {
    if (hasData && hasNextPage && !isFetching && !isError) {
      fetchNextPage();
    }
  }, [hasData, hasNextPage, isFetching, isError, fetchNextPage]);

  const retry = useCallback(() => {
    if (skip) {
      setOfflineSince(null);
    } else if (hasData && !isFromCache) {
      fetchNextPage();
    } else {
      refetch();
    }
  }, [skip, hasData, isFromCache, fetchNextPage, refetch]);

  return {
    status,
    posts: isOfflineResults ? offlinePosts : isFromCache ? cachedPosts : posts,
    errorKind: getNewsErrorKind(error),
    isFromCache,
    cacheNotice: isFromCache && requestFailed,
    isOfflineResults,
    isRefreshing: (hasData || isFromCache) && isFetching && !isFetchingNextPage,
    isLoadingMore: isFetchingNextPage,
    hasMore: isFromCache ? false : hasNextPage,
    loadMoreFailed: !isOfflineResults && hasData && requestFailed,
    refresh,
    loadMore,
    retry,
  };
}
