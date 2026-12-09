import { configureStore } from '@reduxjs/toolkit';

import {
  installFakeWordPress,
  makeWordPressPost,
  makeWordPressPosts,
} from '../../../test-utils/fakeWordPress';
import {
  NEWS_PAGE_SIZE,
  WORDPRESS_API_URL,
  getNewsErrorKind,
  newsApi,
} from '../newsApi';

function makeStore() {
  return configureStore({
    reducer: { [newsApi.reducerPath]: newsApi.reducer },
    middleware: getDefault => getDefault().concat(newsApi.middleware),
  });
}

afterEach(() => jest.restoreAllMocks());

describe('newsApi.getPosts', () => {
  it('requests the first page of the WordPress posts endpoint', async () => {
    const fetchMock = installFakeWordPress(() => ({
      body: [makeWordPressPost(1)],
      totalPages: 1,
    }));
    const store = makeStore();
    await store.dispatch(newsApi.endpoints.getPosts.initiate());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL((fetchMock.mock.calls[0][0] as Request).url);
    expect(`${url.origin}${url.pathname}`).toBe(`${WORDPRESS_API_URL}posts`);
    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('per_page')).toBe(String(NEWS_PAGE_SIZE));
    expect(url.searchParams.get('_embed')).toBe(
      'author,wp:featuredmedia,wp:term',
    );
    const fields = url.searchParams.get('_fields')?.split(',');
    expect(fields).toEqual(
      expect.arrayContaining(['_embedded', 'acf', 'author']),
    );
  });

  it('maps posts and reads the WordPress page count from the header', async () => {
    installFakeWordPress(() => ({
      body: [makeWordPressPost(7), 'junk', makeWordPressPost(8)],
      totalPages: 4,
    }));
    const store = makeStore();
    const result = await store.dispatch(newsApi.endpoints.getPosts.initiate());

    const page = result.data?.pages[0];
    expect(page?.posts.map(post => post.id)).toEqual([7, 8]);
    expect(page?.totalPages).toBe(4);
    expect(page?.page).toBe(1);
  });

  it('loads the next page, then reports no further page after the last', async () => {
    installFakeWordPress(({ page }) => ({
      body: makeWordPressPosts(page * 100, 2),
      totalPages: 2,
    }));
    const store = makeStore();
    const first = await store.dispatch(newsApi.endpoints.getPosts.initiate());
    expect(first.hasNextPage).toBe(true);

    const second = await store.dispatch(
      newsApi.endpoints.getPosts.initiate(undefined, {
        direction: 'forward',
      }),
    );
    expect(second.data?.pages.map(p => p.page)).toEqual([1, 2]);
    expect(second.data?.pageParams).toEqual([1, 2]);
    expect(second.hasNextPage).toBe(false);
  });

  it('without a page-count header, keeps paging while pages are full', async () => {
    installFakeWordPress(() => ({
      body: makeWordPressPosts(1, NEWS_PAGE_SIZE),
      totalPages: null,
    }));
    const store = makeStore();
    const result = await store.dispatch(newsApi.endpoints.getPosts.initiate());
    expect(result.data?.pages[0].totalPages).toBeNull();
    expect(result.hasNextPage).toBe(true);
  });

  it('classifies a network failure', async () => {
    installFakeWordPress(() => 'network-error');
    const store = makeStore();
    const result = await store.dispatch(newsApi.endpoints.getPosts.initiate());
    expect(result.isError).toBe(true);
    expect(getNewsErrorKind(result.error)).toBe('network');
  });

  it('classifies an HTTP error as a server error', async () => {
    installFakeWordPress(() => ({ status: 500, body: { code: 'oops' } }));
    const store = makeStore();
    const result = await store.dispatch(newsApi.endpoints.getPosts.initiate());
    expect(result.isError).toBe(true);
    expect(getNewsErrorKind(result.error)).toBe('server');
  });

  it('treats a response that is not a list of posts as an error', async () => {
    installFakeWordPress(() => ({ body: { message: 'not a list' } }));
    const store = makeStore();
    const result = await store.dispatch(newsApi.endpoints.getPosts.initiate());
    expect(result.isError).toBe(true);
    expect(getNewsErrorKind(result.error)).toBe('server');
  });
});
