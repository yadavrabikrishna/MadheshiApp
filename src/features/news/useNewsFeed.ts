import { useCallback, useEffect, useMemo } from 'react';

import {
  loadCachedFeed,
  saveCachedFeed,
  selectCachedFeed,
  selectCachedFeedStatus,
} from '../newsCache';
import { useAppDispatch, useAppSelector } from '../../store';

import { getNewsErrorKind, useGetPostsInfiniteQuery } from './newsApi';
import type { NewsErrorKind, NewsPost } from './newsTypes';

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

/** The News feed state for the UI, on top of the RTK Query infinite query. */
export function useNewsFeed(): NewsFeed {
  const dispatch = useAppDispatch();
  const cachedPosts = useAppSelector(selectCachedFeed);
  const cacheStatus = useAppSelector(selectCachedFeedStatus);
  const query = useGetPostsInfiniteQuery();
  const {
    data,
    error,
    isError,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = query;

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

  // Every successful fetch refreshes the stored copy (best effort).
  useEffect(() => {
    if (posts.length > 0) {
      dispatch(saveCachedFeed(posts));
    }
  }, [dispatch, posts]);

  const hasData = data !== undefined;
  const isFromCache = !hasData && cachedPosts.length > 0;
  const requestFailed = isError && !isFetching;
  let status: NewsFeed['status'];
  if (hasData) {
    status = posts.length === 0 ? 'empty' : 'ready';
  } else if (isFromCache) {
    status = 'ready';
  } else if (requestFailed && cacheStatus === 'ready') {
    status = 'error';
  } else {
    // First request running, or it failed while the stored copy is still being read.
    status = 'loading';
  }

  const refresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasData && hasNextPage && !isFetching && !isError) {
      fetchNextPage();
    }
  }, [hasData, hasNextPage, isFetching, isError, fetchNextPage]);

  const retry = useCallback(() => {
    if (hasData && !isFromCache) {
      fetchNextPage();
    } else {
      refetch();
    }
  }, [hasData, isFromCache, fetchNextPage, refetch]);

  return {
    status,
    posts: isFromCache ? cachedPosts : posts,
    errorKind: getNewsErrorKind(error),
    isFromCache,
    cacheNotice: isFromCache && requestFailed,
    isRefreshing: (hasData || isFromCache) && isFetching && !isFetchingNextPage,
    isLoadingMore: isFetchingNextPage,
    hasMore: isFromCache ? false : hasNextPage,
    loadMoreFailed: hasData && requestFailed,
    refresh,
    loadMore,
    retry,
  };
}
