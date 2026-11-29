import { useCallback, useMemo } from 'react';

import { getNewsErrorKind, useGetPostsInfiniteQuery } from './newsApi';
import type { NewsErrorKind, NewsPost } from './newsTypes';

export interface NewsFeed {
  /** `loading`: first request; `error`: it failed and nothing is shown yet. */
  status: 'loading' | 'error' | 'empty' | 'ready';
  posts: NewsPost[];
  errorKind: NewsErrorKind;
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

  const hasData = data !== undefined;
  let status: NewsFeed['status'];
  if (!hasData) {
    status = isError && !isFetching ? 'error' : 'loading';
  } else {
    status = posts.length === 0 ? 'empty' : 'ready';
  }

  const refresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching && !isError) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetching, isError, fetchNextPage]);

  const retry = useCallback(() => {
    if (hasData) {
      fetchNextPage();
    } else {
      refetch();
    }
  }, [hasData, fetchNextPage, refetch]);

  return {
    status,
    posts,
    errorKind: getNewsErrorKind(error),
    isRefreshing: hasData && isFetching && !isFetchingNextPage,
    isLoadingMore: isFetchingNextPage,
    hasMore: hasNextPage,
    loadMoreFailed: hasData && isError && !isFetching,
    refresh,
    loadMore,
    retry,
  };
}
