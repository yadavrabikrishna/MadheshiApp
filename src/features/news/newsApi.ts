import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { mapWordPressArticle } from './article';
import type { ArticleErrorKind, NewsArticle } from './articleTypes';
import type { NewsErrorKind, NewsPage } from './newsTypes';
import { mapWordPressPost } from './wordpress';

/** The public Madheshi.com WordPress REST API (V1's editorial source; read only). */
export const WORDPRESS_API_URL = 'https://madheshi.com/wp-json/wp/v2/';

/** Posts per page. WordPress allows up to 100; the feed loads more on scroll. */
export const NEWS_PAGE_SIZE = 10;

/**
 * Only the fields the feed reads (including the author and the `acf` source
 * fields), plus `_embedded` so the author name, the featured image and the
 * category names arrive in the same request (`_links` is needed for `_embed` to work with `_fields`).
 */
const POST_FIELDS =
  'id,date,link,title,excerpt,featured_media,categories,author,acf,_links,_embedded';

/** `content`, the `acf` source fields and the embedded author / image / categories for the detail screen. */
const ARTICLE_FIELDS =
  'id,date,link,title,content,featured_media,categories,author,acf,_links,_embedded';

export const newsApi = createApi({
  reducerPath: 'newsApi',
  baseQuery: fetchBaseQuery({ baseUrl: WORDPRESS_API_URL, timeout: 20000 }),
  endpoints: build => ({
    /** The latest posts, newest first, one WordPress page at a time. */
    getPosts: build.infiniteQuery<NewsPage, void, number>({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (lastPage, _pages, lastPageParam) => {
          const hasMore =
            lastPage.totalPages !== null
              ? lastPageParam < lastPage.totalPages
              : lastPage.posts.length >= lastPage.perPage;
          return hasMore ? lastPageParam + 1 : undefined;
        },
      },
      queryFn: async ({ pageParam }, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: 'posts',
          params: {
            page: pageParam,
            per_page: NEWS_PAGE_SIZE,
            _embed: 'author,wp:featuredmedia,wp:term',
            _fields: POST_FIELDS,
          },
        });
        if (result.error) {
          return { error: result.error };
        }
        if (!Array.isArray(result.data)) {
          // A 200 that is not a list of posts (e.g. an HTML page from a proxy).
          return {
            error: {
              status: 'PARSING_ERROR' as const,
              originalStatus: result.meta?.response?.status ?? 200,
              data: '',
              error: 'Unexpected WordPress response',
            },
          };
        }
        const totalPages = Number.parseInt(
          result.meta?.response?.headers.get('X-WP-TotalPages') ?? '',
          10,
        );
        return {
          data: {
            posts: result.data.flatMap(item => {
              const post = mapWordPressPost(item);
              return post ? [post] : [];
            }),
            totalPages: Number.isFinite(totalPages) ? totalPages : null,
            page: pageParam,
            perPage: NEWS_PAGE_SIZE,
          },
        };
      },
    }),

    /** One full article by WordPress post ID (the Article Detail screen). */
    getArticle: build.query<NewsArticle, number>({
      queryFn: async (id, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: `posts/${id}`,
          params: {
            _embed: 'author,wp:featuredmedia,wp:term',
            _fields: ARTICLE_FIELDS,
          },
        });
        if (result.error) {
          return { error: result.error };
        }
        const article = mapWordPressArticle(result.data);
        if (!article) {
          return {
            error: {
              status: 'PARSING_ERROR' as const,
              originalStatus: result.meta?.response?.status ?? 200,
              data: '',
              error: 'Unexpected WordPress response',
            },
          };
        }
        return { data: article };
      },
    }),
  }),
});

export const { useGetPostsInfiniteQuery, useGetArticleQuery } = newsApi;

/** Classifies a failed request for the UI; the raw error is never displayed. */
export function getNewsErrorKind(error: unknown): NewsErrorKind {
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? (error as { status: unknown }).status
      : undefined;
  return status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR'
    ? 'network'
    : 'server';
}

/**
 * Classifies a failed article request: `notFound` for a missing, private or
 * forbidden post (an invalid or unavailable ID), `network` when the server could
 * not be reached, `server` for anything else.
 */
export function getArticleErrorKind(error: unknown): ArticleErrorKind {
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? (error as { status: unknown }).status
      : undefined;
  if (status === 404 || status === 401 || status === 403 || status === 410) {
    return 'notFound';
  }
  return status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR'
    ? 'network'
    : 'server';
}
