import { configureStore } from '@reduxjs/toolkit';

import type { NewsPost } from '../../news';
import type { NewsCacheRepository } from '../../../storage/newsCacheRepository';
import {
  loadCachedArticle,
  loadCachedFeed,
  newsCacheReducer,
  saveCachedArticle,
  saveCachedFeed,
  selectCachedFeed,
  selectCachedFeedStatus,
  type NewsCacheThunkExtra,
} from '..';

const post = (id: number): NewsPost => ({
  id,
  title: `Post ${id}`,
  excerpt: '',
  date: '2026-11-20T09:30:00',
  link: `https://madheshi.com/p-${id}/`,
  imageUrl: null,
  categories: [],
  categoryIds: [],
  author: null,
  sourceName: null,
  sourceUrl: null,
});

function setup(overrides: Partial<NewsCacheRepository> = {}) {
  const repository: NewsCacheRepository = {
    loadFeed: jest.fn().mockResolvedValue([]),
    replaceFeed: jest.fn().mockResolvedValue(undefined),
    getArticle: jest.fn().mockResolvedValue(null),
    putArticle: jest.fn().mockResolvedValue(undefined),
    findArticleIds: jest.fn().mockResolvedValue([]),
    loadCategories: jest.fn().mockResolvedValue([]),
    replaceCategories: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  const extra: NewsCacheThunkExtra = { newsCacheRepository: repository };
  const store = configureStore({
    reducer: { newsCache: newsCacheReducer },
    middleware: getDefault => getDefault({ thunk: { extraArgument: extra } }),
  });
  return { store, repository };
}

describe('news cache state', () => {
  it('starts empty and idle', () => {
    const { store } = setup();
    expect(selectCachedFeedStatus(store.getState())).toBe('idle');
    expect(selectCachedFeed(store.getState())).toEqual([]);
  });

  it('loads the stored feed once', async () => {
    const { store, repository } = setup({
      loadFeed: jest.fn().mockResolvedValue([post(1), post(2)]),
    });
    await store.dispatch(loadCachedFeed());
    await store.dispatch(loadCachedFeed());
    expect(repository.loadFeed).toHaveBeenCalledTimes(1);
    expect(selectCachedFeedStatus(store.getState())).toBe('ready');
    expect(selectCachedFeed(store.getState()).map(p => p.id)).toEqual([1, 2]);
  });

  it('treats an unreadable cache as empty, never as an error', async () => {
    const { store } = setup({
      loadFeed: jest.fn().mockRejectedValue(new Error('disk')),
    });
    await store.dispatch(loadCachedFeed());
    expect(selectCachedFeedStatus(store.getState())).toBe('ready');
    expect(selectCachedFeed(store.getState())).toEqual([]);
  });

  it('a successful fetch updates the cache and the in-memory copy', async () => {
    const { store, repository } = setup();
    await store.dispatch(saveCachedFeed([post(9), post(8)]));
    expect(repository.replaceFeed).toHaveBeenCalledWith([post(9), post(8)]);
    expect(selectCachedFeed(store.getState()).map(p => p.id)).toEqual([9, 8]);
  });

  it('an older read never replaces a newer saved feed', async () => {
    let finishRead: (posts: NewsPost[]) => void = () => {};
    const { store } = setup({
      loadFeed: jest.fn().mockReturnValue(
        new Promise<NewsPost[]>(resolve => {
          finishRead = resolve;
        }),
      ),
    });
    const reading = store.dispatch(loadCachedFeed());
    await store.dispatch(saveCachedFeed([post(9)]));
    finishRead([post(1)]);
    await reading;
    expect(selectCachedFeed(store.getState()).map(p => p.id)).toEqual([9]);
  });

  it('ignores a failed cache write', async () => {
    const { store } = setup({
      replaceFeed: jest.fn().mockRejectedValue(new Error('full')),
      putArticle: jest.fn().mockRejectedValue(new Error('full')),
    });
    await expect(
      store.dispatch(saveCachedFeed([post(1)])).unwrap(),
    ).resolves.toBeUndefined();
    await expect(
      store
        .dispatch(
          saveCachedArticle({ id: 1 } as Parameters<
            typeof saveCachedArticle
          >[0]),
        )
        .unwrap(),
    ).resolves.toBeUndefined();
  });

  it('reads one cached article, or null when missing or unreadable', async () => {
    const { store } = setup({
      getArticle: jest
        .fn()
        .mockResolvedValueOnce({ id: 3 })
        .mockRejectedValueOnce(new Error('disk')),
    });
    expect((await store.dispatch(loadCachedArticle(3)).unwrap())?.id).toBe(3);
    expect(await store.dispatch(loadCachedArticle(4)).unwrap()).toBeNull();
  });
});
