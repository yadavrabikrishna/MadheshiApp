import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { isSameSlug } from '../articleLinks/parseArticleUrl';
import { mapWordPressArticle } from './article';
import { isEligibleCategory, mapWordPressCategory } from './categories';
import type { ArticleErrorKind, NewsArticle } from './articleTypes';
import type {
  NewsCategory,
  NewsErrorKind,
  NewsFeedFilter,
  NewsPage,
} from './newsTypes';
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

/** The most WordPress returns per request. */
export const CATEGORY_PAGE_SIZE = 100;

const unexpected = (originalStatus: number) => ({
  status: 'PARSING_ERROR' as const,
  originalStatus,
  data: '',
  error: 'Unexpected WordPress response',
});

/** What WordPress says a website slug is. */
export type SlugMatch =
  | { kind: 'article'; id: number }
  | { kind: 'page' }
  /** Several posts, or a post and a page: the app does not choose. */
  | { kind: 'ambiguous' }
  /** No published post or page: a category, a removed post, or nothing. */
  | { kind: 'none' };

/** The IDs of the listed entries whose slug is exactly `slug`. */
const idsForSlug = (data: unknown[], slug: string) =>
  (data as { id?: unknown; slug?: unknown }[]).flatMap(entry =>
    typeof entry?.id === 'number' &&
    Number.isInteger(entry.id) &&
    entry.id > 0 &&
    isSameSlug(entry.slug, slug)
      ? [entry.id]
      : [],
  );

const isTopLevelPage = (page: unknown) =>
  !((page as { parent?: unknown } | null)?.parent as number);

export const newsApi = createApi({
  reducerPath: 'newsApi',
  baseQuery: fetchBaseQuery({ baseUrl: WORDPRESS_API_URL, timeout: 20000 }),
  endpoints: build => ({
    /**
     * The latest posts, newest first, one WordPress page at a time. A filter
     * adds WordPress `search` / `categories`; each combination is its own cache
     * entry, dropped when unused so it starts from page 1 again.
     */
    getPosts: build.infiniteQuery<NewsPage, NewsFeedFilter | void, number>({
      keepUnusedDataFor: 0,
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
      queryFn: async (
        { queryArg, pageParam },
        _api,
        _extraOptions,
        baseQuery,
      ) => {
        const result = await baseQuery({
          url: 'posts',
          params: {
            page: pageParam,
            per_page: NEWS_PAGE_SIZE,
            _embed: 'author,wp:featuredmedia,wp:term',
            _fields: POST_FIELDS,
            ...(queryArg?.search ? { search: queryArg.search } : {}),
            ...(queryArg?.categoryId
              ? { categories: queryArg.categoryId }
              : {}),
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

    /**
     * Every eligible top-level category. All pages must succeed and be
     * readable, so an incomplete list is never returned (or stored).
     */
    getCategories: build.query<NewsCategory[], void>({
      queryFn: async (_arg, _api, _extraOptions, baseQuery) => {
        const categories: NewsCategory[] = [];
        let page = 1;
        let lastPage = 1;
        do {
          const result = await baseQuery({
            url: 'categories',
            params: {
              parent: 0,
              page,
              per_page: CATEGORY_PAGE_SIZE,
              _fields: 'id,name,slug,parent,count',
            },
          });
          if (result.error) {
            return { error: result.error };
          }
          const status = result.meta?.response?.status ?? 200;
          if (!Array.isArray(result.data)) {
            return { error: unexpected(status) };
          }
          for (const item of result.data) {
            const category = mapWordPressCategory(item);
            if (!category) {
              return { error: unexpected(status) };
            }
            categories.push(category);
          }
          const header = Number.parseInt(
            result.meta?.response?.headers.get('X-WP-TotalPages') ?? '',
            10,
          );
          if (Number.isFinite(header)) {
            lastPage = header;
          } else if (result.data.length === CATEGORY_PAGE_SIZE) {
            lastPage = page + 1;
          }
          page += 1;
        } while (page <= lastPage);
        return { data: categories.filter(isEligibleCategory) };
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

    /**
     * Classifies a website slug by asking for a published post and a published
     * page with it. Both requests must succeed, or the answer is an error.
     */
    resolveSlug: build.query<SlugMatch, string>({
      keepUnusedDataFor: 0,
      queryFn: async (slug, _api, _extraOptions, baseQuery) => {
        const [posts, pages] = await Promise.all([
          baseQuery({ url: 'posts', params: { slug, _fields: 'id,slug' } }),
          baseQuery({
            url: 'pages',
            params: { slug, _fields: 'id,slug,parent' },
          }),
        ]);
        const error = posts.error ?? pages.error;
        if (error) {
          return { error };
        }
        if (!Array.isArray(posts.data) || !Array.isArray(pages.data)) {
          return {
            error: {
              status: 'PARSING_ERROR' as const,
              originalStatus: 200,
              data: '',
              error: 'Unexpected WordPress response',
            },
          };
        }
        const postIds = idsForSlug(posts.data, slug);
        // A child page lives at `/parent/slug/`, so it is not this address.
        const pageIds = idsForSlug(pages.data.filter(isTopLevelPage), slug);
        if (postIds.length === 1 && pageIds.length === 0) {
          return { data: { kind: 'article' as const, id: postIds[0] } };
        }
        if (postIds.length === 0) {
          return {
            data: { kind: pageIds.length ? ('page' as const) : 'none' },
          };
        }
        return { data: { kind: 'ambiguous' as const } };
      },
    }),
  }),
});

export const {
  useGetPostsInfiniteQuery,
  useGetArticleQuery,
  useGetCategoriesQuery,
} = newsApi;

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

/** 4xx answers that only mean "try again later". */
const TRANSIENT_STATUSES = [408, 429];

/**
 * Why a slug could not be classified. `rejected` is a 4xx answer from the API
 * itself (route missing or blocked): it says nothing about the article. A
 * timeout or rate limit answer is a `server` failure, so a saved copy is used.
 */
export function getSlugErrorKind(
  error: unknown,
): 'network' | 'server' | 'rejected' {
  if (getNewsErrorKind(error) === 'network') {
    return 'network';
  }
  const status = (error as { status?: unknown } | null | undefined)?.status;
  return typeof status === 'number' &&
    status >= 400 &&
    status < 500 &&
    !TRANSIENT_STATUSES.includes(status)
    ? 'rejected'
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
