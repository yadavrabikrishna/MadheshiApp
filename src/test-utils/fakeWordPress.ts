/**
 * Test-only stand-in for the Madheshi.com WordPress REST API. Tests install it
 * on `fetch`; nothing here ships in the app and none of it is real news.
 */

export interface FakeWordPressPostOptions {
  title?: string;
  excerpt?: string;
  date?: string;
  imageUrl?: string | null;
  /** Category names to embed (`wp:term`); a tag is also embedded to prove tags are ignored. */
  categories?: string[];
  /** The post's `categories` ID array (omitted when undefined). */
  categoryIds?: number[];
  /** Embedded author display name (omitted when null or undefined). */
  author?: string | null;
  /** The post's `acf` object exactly as WordPress would send it (omitted when undefined). */
  acf?: unknown;
}

/** A post in the WordPress REST shape (`_embed=author,wp:featuredmedia,wp:term`, `_fields=...`). */
export function makeWordPressPost(
  id: number,
  {
    title = `Test headline ${id}`,
    excerpt = `<p>Test summary ${id}</p>\n`,
    date = '2026-11-20T09:30:00',
    imageUrl = `https://example.test/images/${id}.jpg`,
    categories = [],
    categoryIds,
    author = null,
    acf,
  }: FakeWordPressPostOptions = {},
) {
  return {
    id,
    date,
    link: `https://example.test/post-${id}/`,
    title: { rendered: title },
    excerpt: { rendered: excerpt, protected: false },
    featured_media: imageUrl ? id * 10 : 0,
    _links: {},
    ...(acf === undefined ? {} : { acf }),
    ...(categoryIds === undefined ? {} : { categories: categoryIds }),
    ...(imageUrl || categories.length > 0 || author
      ? {
          _embedded: {
            ...(author ? { author: [{ id: 7, name: author }] } : {}),
            ...(imageUrl
              ? {
                  'wp:featuredmedia': [
                    {
                      id: id * 10,
                      source_url: imageUrl,
                      media_details: {
                        sizes: { medium_large: { source_url: imageUrl } },
                      },
                    },
                  ],
                }
              : {}),
            ...(categories.length > 0
              ? {
                  'wp:term': [
                    categories.map(name => ({ taxonomy: 'category', name })),
                    [{ taxonomy: 'post_tag', name: 'a-tag' }],
                  ],
                }
              : {}),
          },
        }
      : {}),
  };
}

export type FakeWordPressReply =
  | { status?: number; body?: unknown; totalPages?: number | null }
  /** A non-JSON answer, such as a proxy or security plugin's error page. */
  | { status?: number; html: string }
  | 'network-error';

export interface FakeWordPressRequest {
  url: URL;
  /** The post ID when the request is `posts/{id}` (an article), else null (the feed). */
  postId: number | null;
  page: number;
  perPage: number;
}

/**
 * Replaces `global.fetch`. `respond` decides each reply; the returned mock lists
 * every request made (`mock.calls`). Restore with `jest.restoreAllMocks()`.
 */
export function installFakeWordPress(
  respond: (
    request: FakeWordPressRequest,
  ) => FakeWordPressReply | Promise<FakeWordPressReply>,
  /** Answers `categories` requests, which never reach `respond`. */
  categories: (
    url: URL,
  ) => FakeWordPressReply | Promise<FakeWordPressReply> = () => ({ body: [] }),
) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input: RequestInfo | URL) => {
      const raw =
        typeof input === 'string'
          ? input
          : input instanceof URL
          ? input.href
          : input.url;
      const url = new URL(raw);
      const idMatch = /\/posts\/(\d+)$/.exec(url.pathname);
      const reply = url.pathname.endsWith('/categories')
        ? await categories(url)
        : await respond({
            url,
            postId: idMatch ? Number(idMatch[1]) : null,
            page: Number(url.searchParams.get('page') ?? '1'),
            perPage: Number(url.searchParams.get('per_page') ?? '10'),
          });
      if (reply === 'network-error') {
        throw new TypeError('Network request failed');
      }
      if ('html' in reply) {
        return new Response(reply.html, {
          status: reply.status ?? 200,
          headers: { 'Content-Type': 'text/html' },
        });
      }
      const headers = new Headers({ 'Content-Type': 'application/json' });
      if (reply.totalPages !== null && reply.totalPages !== undefined) {
        headers.set('X-WP-TotalPages', String(reply.totalPages));
      }
      return new Response(JSON.stringify(reply.body ?? []), {
        status: reply.status ?? 200,
        headers,
      });
    });
}

/** `count` posts with consecutive IDs starting at `firstId`. */
export const makeWordPressPosts = (firstId: number, count: number) =>
  Array.from({ length: count }, (_, index) =>
    makeWordPressPost(firstId + index),
  );

export interface FakeWordPressArticleOptions {
  title?: string;
  /** `content.rendered` HTML exactly as WordPress would send it. */
  contentHtml?: string;
  date?: string;
  author?: string | null;
  /** The post's `acf` object, exactly as WordPress would send it (omitted when undefined). */
  acf?: unknown;
  imageUrl?: string | null;
  imageAlt?: string;
  categories?: string[];
  isProtected?: boolean;
}

/** A single post in the WordPress REST shape (`_embed=author,wp:featuredmedia,wp:term`). */
export function makeWordPressArticle(
  id: number,
  {
    title = `Test headline ${id}`,
    contentHtml = `<p>Full text of article ${id}.</p>`,
    date = '2026-11-20T09:30:00',
    author = 'Test Author',
    acf,
    imageUrl = `https://example.test/images/${id}-large.jpg`,
    imageAlt = '',
    categories = [],
    isProtected = false,
  }: FakeWordPressArticleOptions = {},
) {
  return {
    id,
    date,
    link: `https://example.test/post-${id}/`,
    title: { rendered: title },
    content: { rendered: contentHtml, protected: isProtected },
    author: 7,
    ...(acf === undefined ? {} : { acf }),
    featured_media: imageUrl ? id * 10 : 0,
    categories: categories.map((_, index) => index + 1),
    _links: {},
    _embedded: {
      ...(author ? { author: [{ id: 7, name: author }] } : {}),
      ...(imageUrl
        ? {
            'wp:featuredmedia': [
              {
                id: id * 10,
                alt_text: imageAlt,
                source_url: imageUrl,
                media_details: {
                  sizes: { large: { source_url: imageUrl } },
                },
              },
            ],
          }
        : {}),
      'wp:term': [
        categories.map((name, index) => ({
          id: index + 1,
          name,
          taxonomy: 'category',
        })),
        [{ id: 99, name: 'a-tag', taxonomy: 'post_tag' }],
      ],
    },
  };
}
