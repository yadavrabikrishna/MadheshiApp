/**
 * Issue #97 on the real app: the "show bookmarks icon" setting (default on,
 * persisted in the preferences table) and the Saved News entry in Settings,
 * which opens the existing Saved Articles screen in the News stack.
 */
import { CommonActions } from '@react-navigation/native';
import { act, fireEvent, screen } from '@testing-library/react-native';
import type { DatabaseSync } from 'node:sqlite';

import { mapWordPressArticle } from '../src/features/news/article';
import { en } from '../src/i18n/resources/en';
import { createBookmarksRepository } from '../src/storage/bookmarksRepository';
import { runMigrations } from '../src/storage/migrations';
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

beforeEach(() => {
  installFakeWordPress(({ postId }) =>
    postId === null
      ? {
          body: [makeWordPressPost(1, { title: 'Feed fixture' })],
          totalPages: 1,
        }
      : { body: makeWordPressArticle(postId) },
  );
});

afterEach(() => jest.restoreAllMocks());

type App = Awaited<ReturnType<typeof launchApp>>;

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });
const bookmarksIcon = () =>
  screen.queryByRole('button', { name: en['news.saved.entryLabel'] });
const bookmarksSwitch = () =>
  screen.getByRole('switch', { name: en['settings.showBookmarksShortcut'] });
const savedNewsEntry = () =>
  screen.getByRole('button', { name: en['settings.savedNews.title'] });

const goBack = async (navigationRef: App['navigationRef']) => {
  await act(async () => {
    navigationRef.dispatch(CommonActions.goBack());
  });
};

async function deviceWithSaved(title: string): Promise<DatabaseSync> {
  const raw = createRawTestDatabase();
  const db = createTestDatabase(raw);
  await runMigrations(db);
  const article = mapWordPressArticle(makeWordPressArticle(5, { title }));
  if (!article) {
    throw new Error('fixture did not map');
  }
  await createBookmarksRepository(db).add(article);
  return raw;
}

async function hideIconFromSettings(user: App['user']) {
  await user.press(bottomTab('Settings'));
  await fireEvent(bookmarksSwitch(), 'valueChange', false);
}

describe('bookmarks icon setting', () => {
  it('is on by default and the icon is in the News header', async () => {
    const { user } = await launchApp();
    await user.press(bottomTab('Settings'));
    expect(bookmarksSwitch().props.value).toBe(true);

    await user.press(bottomTab('News'));
    expect(await screen.findByText('Feed fixture')).toBeOnTheScreen();
    expect(bookmarksIcon()).toBeOnTheScreen();
  });

  it('hides the icon at once, keeps the theme/language actions, and shows it again', async () => {
    const { user } = await launchApp();
    await hideIconFromSettings(user);
    expect(bookmarksSwitch().props.value).toBe(false);

    await user.press(bottomTab('News'));
    await screen.findByText('Feed fixture');
    expect(bookmarksIcon()).toBeNull();
    expect(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    ).toBeOnTheScreen();

    await user.press(bottomTab('Settings'));
    await fireEvent(bookmarksSwitch(), 'valueChange', true);
    await user.press(bottomTab('News'));
    expect(bookmarksIcon()).toBeOnTheScreen();
  });

  it('stays hidden after the app restarts', async () => {
    const first = await launchApp();
    await hideIconFromSettings(first.user);
    await act(async () => {
      screen.unmount();
    });

    const second = await launchApp({ database: first.database });
    await second.user.press(bottomTab('Settings'));
    await screen.findByRole('switch', {
      name: en['settings.showBookmarksShortcut'],
    });
    expect(bookmarksSwitch().props.value).toBe(false);
    await second.user.press(bottomTab('News'));
    await screen.findByText('Feed fixture');
    expect(bookmarksIcon()).toBeNull();
  });

  it('leaves the four tabs unchanged', async () => {
    const { user } = await launchApp();
    await hideIconFromSettings(user);
    const tabs = screen.getAllByRole('button', { name: /, tab, \d of \d/ });
    expect(tabs.map(tab => tab.props.accessibilityLabel.split(',')[0])).toEqual(
      ['Home', 'News', 'Calculator', 'Settings'],
    );
  });
});

describe('Saved News entry in Settings', () => {
  it('opens the existing Saved Articles screen inside the News stack, and Back returns to the News list', async () => {
    const database = await deviceWithSaved('Saved from settings');
    const { user, navigationRef } = await launchApp({ database });
    await user.press(bottomTab('Settings'));
    await user.press(savedNewsEntry());

    expect(await screen.findByText('Saved from settings')).toBeOnTheScreen();
    expect(navigationRef.getCurrentRoute()?.name).toBe('SavedArticles');
    expect(
      screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
    ).toHaveLength(4);

    await goBack(navigationRef);
    expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
  });

  it('shows the empty state when nothing is saved', async () => {
    const { user } = await launchApp();
    await user.press(bottomTab('Settings'));
    await user.press(savedNewsEntry());
    expect(
      await screen.findByText(en['news.saved.empty.title']),
    ).toBeOnTheScreen();
  });

  it('still works when the header icon is hidden', async () => {
    const database = await deviceWithSaved('Hidden icon, still reachable');
    const { user, navigationRef } = await launchApp({ database });
    await hideIconFromSettings(user);
    await user.press(savedNewsEntry());

    expect(
      await screen.findByText('Hidden icon, still reachable'),
    ).toBeOnTheScreen();
    expect(navigationRef.getCurrentRoute()?.name).toBe('SavedArticles');
    // A saved article opens offline from here too.
    await user.press(
      screen.getByRole('button', { name: /^Hidden icon, still reachable/ }),
    );
    expect(
      await screen.findByRole('button', {
        name: en['news.bookmark.removeLabel'],
      }),
    ).toBeOnTheScreen();
  });
});
