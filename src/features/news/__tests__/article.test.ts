import { configureStore } from '@reduxjs/toolkit';

import {
  installFakeWordPress,
  makeWordPressArticle,
  makeWordPressPost,
} from '../../../test-utils/fakeWordPress';
import { mapWordPressArticle, restoreSavedArticle } from '../article';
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
      sourceName: null,
      sourceUrl: null,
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

describe('original source (Issue #141)', () => {
  const SOURCE = {
    source_name: 'दावानल संवाददाता',
    source_url: 'https://dawanal.com/2026/12/08/21140/',
  };
  const map = (acf: unknown) =>
    mapWordPressArticle(makeWordPressArticle(5, { acf }));

  it('reads acf.source_name and acf.source_url exactly as supplied', () => {
    expect(map(SOURCE)).toMatchObject({
      sourceName: 'दावानल संवाददाता',
      sourceUrl: 'https://dawanal.com/2026/12/08/21140/',
    });
  });

  it('has no source when the post has no acf, or acf is false or an empty array', () => {
    for (const acf of [undefined, false, [], null, 'text', 7]) {
      expect(map(acf)).toMatchObject({ sourceName: null, sourceUrl: null });
    }
  });

  it('never invents a source from the author, title, link or site', () => {
    const article = mapWordPressArticle(
      makeWordPressArticle(5, {
        title: 'Source: Somewhere',
        author: 'Madheshi Desk',
        contentHtml: '<p>Source: Kantipur</p>',
      }),
    );
    expect(article).toMatchObject({ sourceName: null, sourceUrl: null });
  });

  it('hides a blank or non-text name, and its address with it', () => {
    for (const source_name of ['', '   ', null, 5, undefined]) {
      expect(map({ ...SOURCE, source_name })).toMatchObject({
        sourceName: null,
        sourceUrl: null,
      });
    }
  });

  it('keeps the name as plain text when the address is missing or not a web address', () => {
    for (const source_url of [
      undefined,
      '',
      '   ',
      null,
      42,
      'dawanal.com/post',
      'mailto:a@b.co',
      'ftp://dawanal.com/x',
      'https://',
      'https://dawanal.com/a b',
    ]) {
      expect(map({ source_name: 'दावानल', source_url })).toMatchObject({
        sourceName: 'दावानल',
        sourceUrl: null,
      });
    }
  });

  it('accepts an http address and trims surrounding spaces', () => {
    expect(
      map({ source_name: ' दावानल ', source_url: ' http://dawanal.com/p ' }),
    ).toMatchObject({
      sourceName: 'दावानल',
      sourceUrl: 'http://dawanal.com/p',
    });
  });

  it('decodes HTML entities in the name like every other WordPress text', () => {
    expect(
      map({ source_name: 'Ram &amp; Sons &#8211; News', source_url: '' }),
    ).toMatchObject({ sourceName: 'Ram & Sons – News' });
  });

  it('asks WordPress for the acf field on the article request', async () => {
    const fetchMock = installFakeWordPress(() => ({
      body: makeWordPressArticle(9, { acf: SOURCE }),
    }));
    const store = configureStore({
      reducer: { [newsApi.reducerPath]: newsApi.reducer },
      middleware: getDefault => getDefault().concat(newsApi.middleware),
    });
    const result = await store.dispatch(
      newsApi.endpoints.getArticle.initiate(9),
    );
    const url = new URL((fetchMock.mock.calls[0][0] as Request).url);
    expect(url.searchParams.get('_fields')?.split(',')).toContain('acf');
    expect(result.data).toMatchObject({ sourceName: 'दावानल संवाददाता' });
  });

  describe('a saved snapshot (offline cache and bookmarks)', () => {
    it('round-trips the name and address through JSON', () => {
      const article = map(SOURCE);
      const restored = restoreSavedArticle(JSON.parse(JSON.stringify(article)));
      expect(restored).toEqual(article);
      expect(restored).toMatchObject(
        SOURCE && {
          sourceName: 'दावानल संवाददाता',
          sourceUrl: 'https://dawanal.com/2026/12/08/21140/',
        },
      );
    });

    it('a snapshot saved before the source existed simply has none', () => {
      const legacy = JSON.parse(JSON.stringify(map(SOURCE)));
      delete legacy.sourceName;
      delete legacy.sourceUrl;
      expect(restoreSavedArticle(legacy)).toMatchObject({
        sourceName: null,
        sourceUrl: null,
      });
    });

    it('drops a damaged address, and an address without a name', () => {
      const base = JSON.parse(JSON.stringify(map(SOURCE)));
      expect(
        restoreSavedArticle({ ...base, sourceUrl: 'mailto:a@b.co' }),
      ).toMatchObject({ sourceName: 'दावानल संवाददाता', sourceUrl: null });
      expect(restoreSavedArticle({ ...base, sourceName: '  ' })).toMatchObject({
        sourceName: null,
        sourceUrl: null,
      });
      expect(
        restoreSavedArticle({ ...base, sourceName: 5, sourceUrl: 5 }),
      ).toMatchObject({ sourceName: null, sourceUrl: null });
    });
  });
});
