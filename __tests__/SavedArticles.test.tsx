/**
 * Saved News (Issue #93) on the real app: the header entry point, the list read
 * from SQLite, opening a saved article OFFLINE, removal and navigation. A real
 * Node SQLite database stands in for the device's, and a FAKE WordPress API
 * serves fixtures (and can be switched to "airplane mode").
 */
import { CommonActions } from '@react-navigation/native';
import { act, screen } from '@testing-library/react-native';
import type { DatabaseSync } from 'node:sqlite';
import { StyleSheet } from 'react-native';

import { mapWordPressArticle } from '../src/features/news/article';
import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import { MIGRATIONS, runMigrations } from '../src/storage/migrations';
import { createBookmarksRepository } from '../src/storage/bookmarksRepository';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../src/test-utils/createTestDatabase';
import {
  installFakeWordPress,
  makeWordPressArticle,
  makeWordPressPost,
} from '../src/test-utils/fakeWordPress';
import { launchApp } from '../src/test-utils/launchApp';
import { appColors } from '../src/theme/colors';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('../src/storage/database', () => ({
  openDatabase: () => {
    throw new Error('The native database must not be used in tests');
  },
}));

jest.setTimeout(60000);

let online = true;
let fetchMock: jest.SpyInstance;

beforeEach(() => {
  online = true;
  fetchMock = installFakeWordPress(({ postId }) => {
    if (!online) {
      return 'network-error'; // airplane mode: nothing reaches WordPress
    }
    return postId === null
      ? {
          body: [makeWordPressPost(1, { title: 'Feed fixture' })],
          totalPages: 1,
        }
      : { body: makeWordPressArticle(postId, { title: `Live ${postId}` }) };
  });
});

afterEach(() => jest.restoreAllMocks());

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

const SAVED_BODY =
  '<p>Saved paragraph one</p><h2>Saved heading</h2><ul><li>Saved bullet</li></ul>';

/** Saves articles straight into a fresh device database (as if saved in an earlier session). */
async function deviceWithSaved(
  articles: {
    id: number;
    title: string;
    author?: string | null;
    imageUrl?: string | null;
  }[],
) {
  const raw = createRawTestDatabase();
  const db = createTestDatabase(raw);
  await runMigrations(db);
  let time = 1000;
  const repository = createBookmarksRepository(db, () => (time += 1000));
  for (const { id, title, author = 'Saved Author', imageUrl } of articles) {
    const mapped = mapWordPressArticle(
      makeWordPressArticle(id, {
        title,
        author,
        contentHtml: SAVED_BODY,
        imageUrl:
          imageUrl === undefined
            ? `https://example.test/saved-${id}.jpg`
            : imageUrl,
        date: '2026-11-20T09:30:00',
      }),
    );
    if (!mapped) {
      throw new Error('fixture did not map');
    }
    await repository.add(mapped);
  }
  return raw;
}

type App = Awaited<ReturnType<typeof launchApp>>;

async function openSavedScreen(user: App['user']) {
  await user.press(bottomTab('News'));
  await user.press(
    await screen.findByRole('button', { name: en['news.saved.entryLabel'] }),
  );
}

const goBack = async (navigationRef: App['navigationRef']) => {
  await act(async () => {
    navigationRef.dispatch(CommonActions.goBack());
  });
};

const articleRequests = () =>
  fetchMock.mock.calls.filter(call =>
    /\/posts\/\d+$/.test(new URL((call[0] as Request).url).pathname),
  );

const savedRowIds = (database: DatabaseSync) =>
  (
    database
      .prepare('SELECT article_id FROM article_bookmarks ORDER BY article_id')
      .all() as { article_id: number }[]
  ).map(row => row.article_id);

describe('entry point and navigation', () => {
  it('opens Saved articles from a bookmark icon in the News header, and back returns to the News list', async () => {
    const { user, navigationRef } = await launchApp();
    await user.press(bottomTab('News'));
    await user.press(
      await screen.findByRole('button', { name: en['news.saved.entryLabel'] }),
    );

    expect(navigationRef.getCurrentRoute()?.name).toBe('SavedArticles');
    expect(
      screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
    ).toHaveLength(4);

    await goBack(navigationRef);
    expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
    expect(await screen.findByText('Feed fixture')).toBeOnTheScreen();
  });

  it('keeps the shared header actions next to the entry point', async () => {
    await launchApp().then(async ({ user }) => {
      await user.press(bottomTab('News'));
      expect(
        await screen.findByRole('button', {
          name: en['news.saved.entryLabel'],
        }),
      ).toBeOnTheScreen();
      expect(
        screen.getAllByRole('button', { name: /Change language/ }).length,
      ).toBeGreaterThan(0);
      expect(
        screen.getByRole('button', { name: en['header.switchToDark'] }),
      ).toBeOnTheScreen();
    });
  });

  it('has no entry point on other tabs and does not change the four tabs', async () => {
    const { user } = await launchApp();
    await user.press(bottomTab('Settings'));
    expect(
      screen.queryByRole('button', { name: en['news.saved.entryLabel'] }),
    ).toBeNull();
    const tabs = screen.getAllByRole('button', { name: /, tab, \d of \d/ });
    expect(tabs.map(tab => tab.props.accessibilityLabel.split(',')[0])).toEqual(
      ['Home', 'News', 'Calculator', 'Settings'],
    );
  });
});

describe('the list', () => {
  it('shows the empty state when nothing is saved', async () => {
    const { user } = await launchApp();
    await openSavedScreen(user);

    expect(
      await screen.findByText(en['news.saved.empty.title']),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(en['news.saved.empty.description']),
    ).toBeOnTheScreen();
  });

  it('lists saved articles from SQLite, newest saved first, with title, author, date and image', async () => {
    const database = await deviceWithSaved([
      { id: 1, title: 'मधेशको पहिलो समाचार', author: 'रवि यादव' },
      { id: 2, title: 'Second saved', imageUrl: null },
    ]);
    const { user } = await launchApp({ database });
    await openSavedScreen(user);

    expect(await screen.findByText('Second saved')).toBeOnTheScreen();
    const titles = screen
      .getAllByRole('button', { name: new RegExp(`, `) })
      .map(node => node.props.accessibilityLabel as string)
      .filter(label => !label.includes('tab,') && !label.includes('Remove'));
    expect(titles[0]).toContain('Second saved'); // saved last = first
    expect(titles[1]).toContain('मधेशको पहिलो समाचार');

    expect(screen.getByText('By रवि यादव · Nov 20, 2026')).toBeOnTheScreen();
    expect(
      screen.getByText('By Saved Author · Nov 20, 2026'),
    ).toBeOnTheScreen();
    // First has an image, second a placeholder.
    expect(screen.getAllByTestId('saved-card-image')).toHaveLength(1);
    expect(screen.getAllByTestId('saved-card-image-placeholder')).toHaveLength(
      1,
    );
  });

  it('shows articles saved earlier after the app restarts', async () => {
    const first = await launchApp();
    await first.user.press(bottomTab('News'));
    await first.user.press(
      await screen.findByRole('button', { name: /^Feed fixture/ }),
    );
    await first.user.press(
      await screen.findByRole('button', {
        name: en['news.bookmark.saveLabel'],
      }),
    );
    await screen.findByRole('button', {
      name: en['news.bookmark.removeLabel'],
    });
    await act(async () => {
      screen.unmount();
    });

    const second = await launchApp({ database: first.database });
    await openSavedScreen(second.user);
    expect(await screen.findByText('Live 1')).toBeOnTheScreen();
  });

  it('shows a localized error with a working retry when SQLite cannot be read', async () => {
    const database = await deviceWithSaved([{ id: 1, title: 'Kept' }]);
    const { user } = await launchApp({ database });
    database.exec(
      'ALTER TABLE article_bookmarks RENAME TO article_bookmarks_gone',
    );
    await openSavedScreen(user);

    expect(
      await screen.findByText(en['news.saved.error.title']),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(en['news.saved.error.description']),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/no such table/i)).toBeNull();

    database.exec(
      'ALTER TABLE article_bookmarks_gone RENAME TO article_bookmarks',
    );
    await user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await screen.findByText('Kept')).toBeOnTheScreen();
  });

  it('lists a damaged saved copy with a warning, and it can still be removed', async () => {
    const database = await deviceWithSaved([]);
    database.exec(
      "INSERT INTO article_bookmarks VALUES (9, 'Damaged title', 1, 'not json{', 5)",
    );
    const { user } = await launchApp({ database });
    await openSavedScreen(user);

    expect(await screen.findByText('Damaged title')).toBeOnTheScreen();
    expect(screen.getByText(en['news.saved.unreadableNote'])).toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', {
        name: 'Remove Damaged title from saved articles',
      }),
    );
    expect(
      await screen.findByText(en['news.saved.empty.title']),
    ).toBeOnTheScreen();
    expect(savedRowIds(database)).toEqual([]);
  });

  it('shows labels in Nepali with Devanagari digits while article text stays as saved', async () => {
    const database = await deviceWithSaved([{ id: 1, title: 'मधेशको समाचार' }]);
    const { user } = await launchApp({ database });
    await openSavedScreen(user);
    await screen.findByText('मधेशको समाचार');
    await user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(
      await screen.findByText(/लेखक: Saved Author · [०-९]/),
    ).toBeOnTheScreen();
    expect(screen.getByText('मधेशको समाचार')).toBeOnTheScreen();
  });

  it('uses the dark theme colours', async () => {
    const database = await deviceWithSaved([{ id: 1, title: 'Themed saved' }]);
    const { user } = await launchApp({ database });
    await openSavedScreen(user);
    await screen.findByText('Themed saved');
    expect(
      StyleSheet.flatten(screen.getByText('Themed saved').props.style).color,
    ).toBe(appColors.light.text);
    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(
      StyleSheet.flatten(screen.getByText('Themed saved').props.style).color,
    ).toBe(appColors.dark.text);
  });
});

describe('opening a saved article offline', () => {
  it('shows the full stored content with NO WordPress request, in airplane mode', async () => {
    const database = await deviceWithSaved([
      { id: 5, title: 'Stored for offline' },
    ]);
    online = false; // airplane mode before anything is opened
    const { user, navigationRef } = await launchApp({ database });
    await openSavedScreen(user);
    await user.press(
      await screen.findByRole('button', { name: /^Stored for offline/ }),
    );

    expect(await screen.findByText('Saved paragraph one')).toBeOnTheScreen();
    expect(screen.getByText('Saved heading')).toBeOnTheScreen();
    expect(screen.getByText('Saved bullet')).toBeOnTheScreen();
    expect(screen.getByText('Stored for offline')).toBeOnTheScreen();
    expect(screen.getByText('By Saved Author')).toBeOnTheScreen();
    expect(screen.getByText('Nov 20, 2026')).toBeOnTheScreen();
    // The article itself was never requested; no error screen either.
    expect(articleRequests()).toHaveLength(0);
    expect(screen.queryByText(en['news.article.error.title'])).toBeNull();

    // It opened as ArticleDetail in the News stack, flagged as a saved copy.
    expect(navigationRef.getCurrentRoute()).toMatchObject({
      name: 'ArticleDetail',
      params: { articleId: 5, fromSaved: true },
    });
    expect(
      screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
    ).toHaveLength(4);
    // It is shown as saved (and can be un-saved from here).
    expect(
      await screen.findByRole('button', {
        name: en['news.bookmark.removeLabel'],
      }),
    ).toBeOnTheScreen();
  });

  it('goes back to the saved list, then to the News list', async () => {
    const database = await deviceWithSaved([{ id: 5, title: 'Back test' }]);
    const { user, navigationRef } = await launchApp({ database });
    await openSavedScreen(user);
    await user.press(await screen.findByRole('button', { name: /^Back test/ }));
    await screen.findByText('Saved paragraph one');

    await goBack(navigationRef);
    expect(navigationRef.getCurrentRoute()?.name).toBe('SavedArticles');
    expect(await screen.findByText('Back test')).toBeOnTheScreen();
    await goBack(navigationRef);
    expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
  });

  it('shows "not available" instead of crashing when the saved copy is damaged', async () => {
    const database = await deviceWithSaved([]);
    database.exec(
      "INSERT INTO article_bookmarks VALUES (9, 'Broken', 1, 'not json{', 5)",
    );
    const { user } = await launchApp({ database });
    await openSavedScreen(user);
    await user.press(await screen.findByRole('button', { name: /^Broken/ }));

    expect(
      await screen.findByText(en['news.saved.unavailable.title']),
    ).toBeOnTheScreen();
    expect(articleRequests()).toHaveLength(0);
  });

  it('a normal (non-saved) article still comes from WordPress', async () => {
    const database = await deviceWithSaved([
      { id: 1, title: 'Saved copy of one' },
    ]);
    const { user } = await launchApp({ database });
    await user.press(bottomTab('News'));
    await user.press(
      await screen.findByRole('button', { name: /^Feed fixture/ }),
    );
    expect(await screen.findByText('Live 1')).toBeOnTheScreen(); // the live title, not the saved one
    expect(articleRequests()).toHaveLength(1);
  });
});

describe('removing a saved article', () => {
  it('removes it from the list at once and from SQLite, keeping the others, also after restart', async () => {
    const database = await deviceWithSaved([
      { id: 1, title: 'Keep me' },
      { id: 2, title: 'Remove me' },
    ]);
    const first = await launchApp({ database });
    await openSavedScreen(first.user);
    await screen.findByText('Remove me');

    await first.user.press(
      screen.getByRole('button', {
        name: 'Remove Remove me from saved articles',
      }),
    );
    expect(screen.queryByText('Remove me')).toBeNull();
    expect(screen.getByText('Keep me')).toBeOnTheScreen();
    expect(savedRowIds(database)).toEqual([1]);

    await act(async () => {
      screen.unmount();
    });
    const second = await launchApp({ database });
    await openSavedScreen(second.user);
    expect(await screen.findByText('Keep me')).toBeOnTheScreen();
    expect(screen.queryByText('Remove me')).toBeNull();
  });

  it('shows the empty state after the last one is removed', async () => {
    const database = await deviceWithSaved([{ id: 1, title: 'Only one' }]);
    const { user } = await launchApp({ database });
    await openSavedScreen(user);
    await user.press(
      await screen.findByRole('button', {
        name: 'Remove Only one from saved articles',
      }),
    );
    expect(
      await screen.findByText(en['news.saved.empty.title']),
    ).toBeOnTheScreen();
  });

  it('keeps the item and says so when removing fails', async () => {
    const database = await deviceWithSaved([{ id: 1, title: 'Stubborn' }]);
    const { user } = await launchApp({ database });
    await openSavedScreen(user);
    await screen.findByText('Stubborn');
    database.exec(
      "CREATE TRIGGER fail_delete BEFORE DELETE ON article_bookmarks BEGIN SELECT RAISE(ABORT, 'locked'); END",
    );

    await user.press(
      screen.getByRole('button', {
        name: 'Remove Stubborn from saved articles',
      }),
    );
    expect(
      await screen.findByText(en['news.bookmark.error.remove']),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/locked/)).toBeNull();
    expect(screen.getByText('Stubborn')).toBeOnTheScreen();
    expect(savedRowIds(database)).toEqual([1]);
  });

  it('an article saved from the reader appears in the list when you open it', async () => {
    const { user, navigationRef } = await launchApp();
    await user.press(bottomTab('News'));
    await user.press(
      await screen.findByRole('button', { name: /^Feed fixture/ }),
    );
    await user.press(
      await screen.findByRole('button', {
        name: en['news.bookmark.saveLabel'],
      }),
    );
    await screen.findByRole('button', {
      name: en['news.bookmark.removeLabel'],
    });
    await goBack(navigationRef);

    await user.press(
      await screen.findByRole('button', { name: en['news.saved.entryLabel'] }),
    );
    expect(await screen.findByText('Live 1')).toBeOnTheScreen();
  });
});

// Keeps the DDL referenced so a future schema change is noticed here.
it('uses the bookmarks table defined by migration 2', () => {
  expect(MIGRATIONS[1].name).toBe('create_article_bookmarks');
  expect(np['news.saved.title']).not.toBe(en['news.saved.title']);
});
