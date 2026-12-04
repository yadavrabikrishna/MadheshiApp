import { configureStore } from '@reduxjs/toolkit';

import {
  installFakeWordPress,
  makeWordPressArticle,
  makeWordPressPost,
} from '../../../test-utils/fakeWordPress';
import { mapWordPressArticle } from '../article';
import { WORDPRESS_API_URL, getArticleErrorKind, newsApi } from '../newsApi';

describe('mapWordPressArticle', () => {
  it('maps title, author, date, categories, image and content', () => {
    const article = mapWordPressArticle(
      makeWordPressArticle(77, {
        title: 'शीर्षक &#8211; पूर्ण',
        contentHtml: '<p>पूरा <b>पाठ</b></p>',
        author: 'रवि यादव',
        imageUrl: 'https://example.test/big.jpg',
        imageAlt: 'तस्बिर',
        categories: ['राजनीति', 'समाचार'],
      }),
    );
    expect(article).toMatchObject({
      id: 77,
      title: 'शीर्षक – पूर्ण',
      date: '2026-11-20T09:30:00',
      author: 'रवि यादव',
      categories: ['राजनीति', 'समाचार'],
      imageUrl: 'https://example.test/big.jpg',
      imageAlt: 'तस्बिर',
      isProtected: false,
    });
    expect(article?.blocks).toEqual([
      {
        type: 'paragraph',
        spans: [{ text: 'पूरा ' }, { text: 'पाठ', bold: true }],
      },
    ]);
  });

  it('copes with every optional field missing', () => {
    expect(mapWordPressArticle({ id: 5 })).toEqual({
      id: 5,
      title: '',
      date: '',
      link: '',
      author: null,
      categories: [],
      imageUrl: null,
      imageAlt: '',
      blocks: [],
      isProtected: false,
    });
    const bare = mapWordPressArticle(
      makeWordPressArticle(6, { author: null, imageUrl: null }),
    );
    expect(bare?.author).toBeNull();
    expect(bare?.imageUrl).toBeNull();
  });

  it('gives no content for a password-protected post', () => {
    const article = mapWordPressArticle(
      makeWordPressArticle(8, {
        contentHtml: '<p>Enter the password</p>',
        isProtected: true,
      }),
    );
    expect(article?.isProtected).toBe(true);
    expect(article?.blocks).toEqual([]);
  });

  it('rejects anything without a positive integer ID', () => {
    for (const bad of [null, [], 'x', {}, { id: '5' }, { id: -1 }]) {
      expect(mapWordPressArticle(bad)).toBeNull();
    }
  });
});

describe('getArticleErrorKind', () => {
  it('classifies the failures the screen distinguishes', () => {
    expect(getArticleErrorKind({ status: 404 })).toBe('notFound');
    expect(getArticleErrorKind({ status: 401 })).toBe('notFound');
    expect(getArticleErrorKind({ status: 'FETCH_ERROR' })).toBe('network');
    expect(getArticleErrorKind({ status: 'TIMEOUT_ERROR' })).toBe('network');
    expect(getArticleErrorKind({ status: 500 })).toBe('server');
    expect(getArticleErrorKind({ status: 'PARSING_ERROR' })).toBe('server');
    expect(getArticleErrorKind(undefined)).toBe('server');
  });
});

describe('newsApi.getArticle', () => {
  const makeStore = () =>
    configureStore({
      reducer: { [newsApi.reducerPath]: newsApi.reducer },
      middleware: getDefault => getDefault().concat(newsApi.middleware),
    });
  afterEach(() => jest.restoreAllMocks());

  it('requests posts/{id} for the ID it is given, with the embeds it needs', async () => {
    const fetchMock = installFakeWordPress(({ postId }) => ({
      body: makeWordPressArticle(postId ?? 0),
    }));
    const result = await makeStore().dispatch(
      newsApi.endpoints.getArticle.initiate(4321),
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL((fetchMock.mock.calls[0][0] as Request).url);
    expect(`${url.origin}${url.pathname}`).toBe(
      `${WORDPRESS_API_URL}posts/4321`,
    );
    expect(url.searchParams.get('_embed')).toBe(
      'author,wp:featuredmedia,wp:term',
    );
    expect(url.searchParams.get('_fields')).toContain('content');
    expect(result.data?.id).toBe(4321);
    expect(result.data?.blocks).toHaveLength(1);
  });

  it('reports an unknown post (HTTP 404) as an error the UI can call not-found', async () => {
    installFakeWordPress(() => ({
      status: 404,
      body: { code: 'rest_post_invalid_id', message: 'Invalid post ID.' },
    }));
    const result = await makeStore().dispatch(
      newsApi.endpoints.getArticle.initiate(999999),
    );
    expect(result.isError).toBe(true);
    expect(getArticleErrorKind(result.error)).toBe('notFound');
  });

  it('classifies a network failure and a server failure', async () => {
    installFakeWordPress(() => 'network-error');
    const offline = await makeStore().dispatch(
      newsApi.endpoints.getArticle.initiate(1),
    );
    expect(getArticleErrorKind(offline.error)).toBe('network');

    jest.restoreAllMocks();
    installFakeWordPress(() => ({ status: 502, body: 'bad gateway' }));
    const broken = await makeStore().dispatch(
      newsApi.endpoints.getArticle.initiate(2),
    );
    expect(getArticleErrorKind(broken.error)).toBe('server');
  });

  it('treats a 200 that is not a post (for example a list) as an error', async () => {
    installFakeWordPress(() => ({ body: [makeWordPressPost(1)] }));
    const result = await makeStore().dispatch(
      newsApi.endpoints.getArticle.initiate(1),
    );
    expect(result.isError).toBe(true);
    expect(getArticleErrorKind(result.error)).toBe('server');
  });
});
