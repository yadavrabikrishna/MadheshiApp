import { configureStore } from '@reduxjs/toolkit';

import {
  installFakeWordPress,
  makeWordPressPost,
  makeWordPressPosts,
} from '../../../test-utils/fakeWordPress';
import { filterCachedPosts, mapWordPressCategory } from '../categories';
import { CATEGORY_PAGE_SIZE, newsApi } from '../newsApi';
import { mapWordPressPost } from '../wordpress';

function makeStore() {
  return configureStore({
    reducer: { [newsApi.reducerPath]: newsApi.reducer },
    middleware: getDefault => getDefault().concat(newsApi.middleware),
  });
}

afterEach(() => jest.restoreAllMocks());

const urlOf = (mock: jest.SpyInstance, call: number) =>
  new URL((mock.mock.calls[call][0] as Request).url);

const feed = () =>
  installFakeWordPress(({ page }) => ({
    body: makeWordPressPosts(page * 100, 10),
    totalPages: 3,
  }));

describe('filtered posts', () => {
  it.each([
    [{ search: 'बाढी', categoryId: null }, 'बाढी', null],
    [{ search: '', categoryId: 5 }, null, '5'],
    [{ search: 'flood', categoryId: 5 }, 'flood', '5'],
  ])('sends %j to WordPress', async (filter, search, categories) => {
    const fetchMock = feed();
    await makeStore().dispatch(newsApi.endpoints.getPosts.initiate(filter));
    expect(urlOf(fetchMock, 0).searchParams.get('search')).toBe(search);
    expect(urlOf(fetchMock, 0).searchParams.get('categories')).toBe(categories);
  });

  it('keeps the filters on the next page and starts a new filter at 1', async () => {
    const fetchMock = feed();
    const store = makeStore();
    const filter = { search: 'flood', categoryId: 5 };
    await store.dispatch(newsApi.endpoints.getPosts.initiate(filter));
    await store.dispatch(
      newsApi.endpoints.getPosts.initiate(filter, { direction: 'forward' }),
    );
    const other = await store.dispatch(
      newsApi.endpoints.getPosts.initiate({ search: 'rain', categoryId: 5 }),
    );

    expect(urlOf(fetchMock, 1).searchParams.get('page')).toBe('2');
    expect(urlOf(fetchMock, 1).searchParams.get('search')).toBe('flood');
    expect(urlOf(fetchMock, 1).searchParams.get('categories')).toBe('5');
    expect(urlOf(fetchMock, 2).searchParams.get('page')).toBe('1');
    expect(other.data?.pages).toHaveLength(1);
  });

  it('does not let a late answer replace a newer filter', async () => {
    let release = () => {};
    const held = new Promise<void>(resolve => {
      release = resolve;
    });
    installFakeWordPress(async ({ url }) => {
      const search = url.searchParams.get('search');
      if (search === 'old') {
        await held;
      }
      return { body: [makeWordPressPost(search === 'old' ? 1 : 2)] };
    });
    const store = makeStore();
    const select = (search: string) =>
      newsApi.endpoints.getPosts.select({ search, categoryId: null })(
        store.getState(),
      ).data?.pages[0].posts[0].id;

    const old = store.dispatch(
      newsApi.endpoints.getPosts.initiate({ search: 'old', categoryId: null }),
    );
    await store.dispatch(
      newsApi.endpoints.getPosts.initiate({ search: 'new', categoryId: null }),
    );
    release();
    await old;

    expect(select('new')).toBe(2);
    expect(select('old')).toBe(1);
  });
});

const category = (id: number, count = 20, parent = 0) => ({
  id,
  name: `Category ${id} &amp; more`,
  slug: `category-${id}`,
  parent,
  count,
});

describe('categories', () => {
  const load = () =>
    makeStore().dispatch(newsApi.endpoints.getCategories.initiate());

  it('keeps only top-level categories with more than 10 posts', async () => {
    const fetchMock = installFakeWordPress(
      () => ({}),
      () => ({
        body: [
          category(1, 11),
          category(2, 10),
          category(3, 0),
          category(4, 500, 1),
        ],
        totalPages: 1,
      }),
    );
    const result = await load();

    expect(result.data).toEqual([
      {
        id: 1,
        name: 'Category 1 & more',
        slug: 'category-1',
        parent: 0,
        count: 11,
      },
    ]);
    const url = urlOf(fetchMock, 0);
    expect(url.searchParams.get('parent')).toBe('0');
    expect(url.searchParams.get('per_page')).toBe(String(CATEGORY_PAGE_SIZE));
    expect(url.searchParams.get('_fields')).toBe('id,name,slug,parent,count');
  });

  it('reads every page', async () => {
    const fetchMock = installFakeWordPress(
      () => ({}),
      url => {
        const page = Number(url.searchParams.get('page'));
        return { body: [category(page)], totalPages: 3 };
      },
    );
    const result = await load();
    expect(result.data?.map(item => item.id)).toEqual([1, 2, 3]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['a later page fails', { status: 500, body: {} }],
    ['a later page is HTML', { html: '<p>Blocked</p>' }],
    ['an entry lacks its count', { body: [{ id: 9, name: 'x' }] }],
  ])('returns no partial list when %s', async (_name, second) => {
    installFakeWordPress(
      () => ({}),
      url =>
        url.searchParams.get('page') === '1'
          ? { body: [category(1)], totalPages: 2 }
          : second,
    );
    const result = await load();
    expect(result.isError).toBe(true);
    expect(result.data).toBeUndefined();
  });
});

describe('offline filtering of saved posts', () => {
  const post = (id: number, extra: Parameters<typeof makeWordPressPost>[1]) =>
    mapWordPressPost(makeWordPressPost(id, extra))!;
  const posts = [
    post(1, { title: 'Flood in Bara', categoryIds: [5] }),
    post(2, { title: 'Bara election', categoryIds: [6] }),
    // Cached before category IDs were kept.
    post(3, { title: 'Old flood', categories: ['Category 5 & more'] }),
    post(4, { title: 'No category', excerpt: '<p>A FLOOD story</p>' }),
  ];
  const five = mapWordPressCategory(category(5))!;
  const ids = (list: typeof posts) => list.map(item => item.id);

  it('matches every word in the title or excerpt, ignoring case', () => {
    expect(ids(filterCachedPosts(posts, 'flood', null))).toEqual([1, 3, 4]);
    expect(ids(filterCachedPosts(posts, 'bara  FLOOD', null))).toEqual([1]);
    expect(filterCachedPosts(posts, 'full article text', null)).toEqual([]);
  });

  it('combines the category, falling back to its name for old posts', () => {
    expect(ids(filterCachedPosts(posts, '', five))).toEqual([1, 3]);
    expect(ids(filterCachedPosts(posts, 'old', five))).toEqual([3]);
  });

  it('matches Nepali text within a category', () => {
    const nepali = [
      post(8, { title: 'बारामा बाढी', categoryIds: [5] }),
      post(9, { title: 'बारामा चुनाव', categoryIds: [5] }),
    ];
    expect(ids(filterCachedPosts(nepali, 'बाढी', five))).toEqual([8]);
  });

  it('handles an empty cache', () => {
    expect(filterCachedPosts([], 'flood', five)).toEqual([]);
  });
});
