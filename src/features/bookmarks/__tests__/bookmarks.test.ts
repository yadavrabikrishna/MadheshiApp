import { mapWordPressArticle } from '../../news/article';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../../test-utils/createTestDatabase';
import { makeWordPressArticle } from '../../../test-utils/fakeWordPress';
import { createBookmarksRepository } from '../../../storage/bookmarksRepository';
import type { BookmarksRepository } from '../../../storage/bookmarksRepository';
import { runMigrations } from '../../../storage/migrations';
import { createPreferencesRepository } from '../../../storage/preferencesRepository';
import { createAppStore } from '../../../store';
import {
  addBookmark,
  hydrateBookmarks,
  loadSavedArticle,
  loadSavedArticles,
  removeBookmark,
  selectSavedArticles,
  selectSavedArticlesStatus,
  selectBookmarkFailure,
  selectBookmarksLoadError,
  selectIsBookmarkPending,
  selectIsBookmarked,
} from '..';

const article = (id: number) => {
  const mapped = mapWordPressArticle(makeWordPressArticle(id));
  if (!mapped) {
    throw new Error('fixture did not map');
  }
  return mapped;
};

async function makeStore(overrides: Partial<BookmarksRepository> = {}) {
  const db = createTestDatabase(createRawTestDatabase());
  await runMigrations(db);
  const bookmarksRepository = {
    ...createBookmarksRepository(db),
    ...overrides,
  };
  const store = createAppStore({
    preferencesRepository: createPreferencesRepository(db),
    bookmarksRepository,
    getSystemTheme: () => 'light',
  });
  return { store, bookmarksRepository };
}

describe('bookmarks state', () => {
  it('starts with nothing bookmarked', async () => {
    const { store } = await makeStore();
    await store.dispatch(hydrateBookmarks());
    expect(store.getState().bookmarks.ids).toEqual([]);
    expect(selectBookmarksLoadError(store.getState())).toBeNull();
  });

  it('adds a bookmark: saved in SQLite and reflected in the state', async () => {
    const { store, bookmarksRepository } = await makeStore();
    await store.dispatch(addBookmark(article(3)));

    expect(selectIsBookmarked(3)(store.getState())).toBe(true);
    expect(selectIsBookmarked(4)(store.getState())).toBe(false);
    expect(selectIsBookmarkPending(3)(store.getState())).toBe(false);
    expect((await bookmarksRepository.get(3))?.article.id).toBe(3);
  });

  it('removes only the chosen bookmark', async () => {
    const { store, bookmarksRepository } = await makeStore();
    await store.dispatch(addBookmark(article(1)));
    await store.dispatch(addBookmark(article(2)));
    await store.dispatch(removeBookmark(1));

    expect(store.getState().bookmarks.ids).toEqual([2]);
    expect(await bookmarksRepository.loadIds()).toEqual([2]);
  });

  it('is pending while a save is in progress, and a second tap is ignored', async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    let calls = 0;
    const { store, bookmarksRepository } = await makeStore();
    const slow: Partial<BookmarksRepository> = {
      add: async saved => {
        calls++;
        await gate;
        return bookmarksRepository.add(saved);
      },
    };
    const { store: slowStore } = await makeStore(slow);

    const first = slowStore.dispatch(addBookmark(article(8)));
    expect(selectIsBookmarkPending(8)(slowStore.getState())).toBe(true);
    await slowStore.dispatch(addBookmark(article(8))); // ignored
    release();
    await first;

    expect(calls).toBe(1);
    expect(selectIsBookmarkPending(8)(slowStore.getState())).toBe(false);
    expect(slowStore.getState().bookmarks.ids).toEqual([8]);
    expect(store.getState().bookmarks.ids).toEqual([]);
  });

  it('keeps the saved state and reports the failure when saving fails', async () => {
    const { store } = await makeStore({
      add: () => Promise.reject(new Error('disk full')),
    });
    await store.dispatch(addBookmark(article(5)));

    expect(selectIsBookmarked(5)(store.getState())).toBe(false);
    expect(selectBookmarkFailure(5)(store.getState())).toBe('save');
    expect(selectIsBookmarkPending(5)(store.getState())).toBe(false);
  });

  it('keeps the bookmark and reports the failure when removing fails, and clears it on retry', async () => {
    let fail = true;
    const { store, bookmarksRepository } = await makeStore();
    const { store: flaky } = await makeStore({
      remove: id =>
        fail
          ? Promise.reject(new Error('locked'))
          : bookmarksRepository.remove(id),
    });
    await flaky.dispatch(addBookmark(article(6)));
    await flaky.dispatch(removeBookmark(6));
    expect(selectIsBookmarked(6)(flaky.getState())).toBe(true);
    expect(selectBookmarkFailure(6)(flaky.getState())).toBe('remove');

    fail = false;
    await flaky.dispatch(removeBookmark(6));
    expect(selectIsBookmarked(6)(flaky.getState())).toBe(false);
    expect(selectBookmarkFailure(6)(flaky.getState())).toBeNull();
    expect(store.getState().bookmarks.failed).toEqual({});
  });

  it('loads the saved bookmarks at startup, and reports a load failure without throwing', async () => {
    const { store, bookmarksRepository } = await makeStore();
    await bookmarksRepository.add(article(10));
    await bookmarksRepository.add(article(11));
    await store.dispatch(hydrateBookmarks());
    expect(store.getState().bookmarks.ids).toEqual([11, 10]);

    const { store: broken } = await makeStore({
      loadIds: () => Promise.reject(new Error('cannot read')),
    });
    await broken.dispatch(hydrateBookmarks());
    expect(broken.getState().bookmarks.ids).toEqual([]);
    expect(selectBookmarksLoadError(broken.getState())).toBe('cannot read');
  });

  it('reports a failure (and never throws) when no bookmark storage was provided', async () => {
    const db = createTestDatabase(createRawTestDatabase());
    await runMigrations(db);
    const store = createAppStore({
      preferencesRepository: createPreferencesRepository(db),
      getSystemTheme: () => 'light',
    });
    await store.dispatch(addBookmark(article(1)));
    expect(selectBookmarkFailure(1)(store.getState())).toBe('save');
    await store.dispatch(hydrateBookmarks());
    expect(selectBookmarksLoadError(store.getState())).not.toBeNull();
  });
});

describe('saved articles list state', () => {
  it('loads summaries newest first (metadata only, no content)', async () => {
    const { store, bookmarksRepository } = await makeStore();
    await bookmarksRepository.add(article(1));
    await bookmarksRepository.add(article(2));
    expect(selectSavedArticlesStatus(store.getState())).toBe('idle');

    await store.dispatch(loadSavedArticles());

    expect(selectSavedArticlesStatus(store.getState())).toBe('ready');
    const items = selectSavedArticles(store.getState());
    expect(items.map(item => item.id)).toEqual([2, 1]);
    expect(items[0]).toMatchObject({
      title: 'Test headline 2',
      author: 'Test Author',
      readable: true,
    });
    expect(items[0]).not.toHaveProperty('blocks');
  });

  it('marks a damaged snapshot unreadable instead of dropping it', async () => {
    const { store } = await makeStore({
      list: async () => [
        { articleId: 5, title: 'Stored title', savedAt: 1, article: null },
      ],
    });
    await store.dispatch(loadSavedArticles());
    expect(selectSavedArticles(store.getState())).toEqual([
      {
        id: 5,
        title: 'Stored title',
        author: null,
        date: '',
        imageUrl: null,
        savedAt: 1,
        readable: false,
      },
    ]);
  });

  it('removing a bookmark drops it from the list at once, and only that one', async () => {
    const { store, bookmarksRepository } = await makeStore();
    await store.dispatch(addBookmark(article(1)));
    await store.dispatch(addBookmark(article(2)));
    await store.dispatch(loadSavedArticles());

    await store.dispatch(removeBookmark(1));
    expect(selectSavedArticles(store.getState()).map(i => i.id)).toEqual([2]);
    expect(await bookmarksRepository.loadIds()).toEqual([2]);
  });

  it('keeps the item in the list when removing fails', async () => {
    const { store } = await makeStore({
      remove: () => Promise.reject(new Error('locked')),
    });
    await store.dispatch(addBookmark(article(1)));
    await store.dispatch(loadSavedArticles());
    await store.dispatch(removeBookmark(1));

    expect(selectSavedArticles(store.getState())).toHaveLength(1);
    expect(selectBookmarkFailure(1)(store.getState())).toBe('remove');
  });

  it('reports a read failure as an error state', async () => {
    const { store } = await makeStore({
      list: () => Promise.reject(new Error('cannot read')),
    });
    await store.dispatch(loadSavedArticles());
    expect(selectSavedArticlesStatus(store.getState())).toBe('error');
    expect(selectSavedArticles(store.getState())).toEqual([]);
  });

  it('reads one saved snapshot, or null when it is not saved', async () => {
    const { store, bookmarksRepository } = await makeStore();
    await bookmarksRepository.add(article(7));

    const found = await store.dispatch(loadSavedArticle(7)).unwrap();
    expect(found?.id).toBe(7);
    expect(await store.dispatch(loadSavedArticle(8)).unwrap()).toBeNull();
  });
});
