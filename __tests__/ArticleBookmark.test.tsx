/**
 * Article bookmarks (Issue #92) on the real app: the Save button on Article
 * Detail, persisted in SQLite (a real Node SQLite database stands in for the
 * device's), with a FAKE WordPress API serving fixtures. There is no Saved News
 * screen yet, so persistence is checked through the app (reopen / restart) and
 * by reading the database table directly.
 */
import { CommonActions } from '@react-navigation/native';
import { act, screen } from '@testing-library/react-native';
import type { DatabaseSync } from 'node:sqlite';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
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
          body: [
            makeWordPressPost(1, { title: 'First fixture' }),
            makeWordPressPost(2, { title: 'Second fixture' }),
          ],
          totalPages: 1,
        }
      : {
          body: makeWordPressArticle(postId, {
            title: `Fixture article ${postId}`,
            contentHtml: `<p>Saved body ${postId}</p>`,
            author: 'Test Author',
            categories: ['Politics'],
          }),
        },
  );
});

afterEach(() => jest.restoreAllMocks());

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

const saveButton = () =>
  screen.findByRole('button', { name: en['news.bookmark.saveLabel'] });
const removeButton = () =>
  screen.findByRole('button', { name: en['news.bookmark.removeLabel'] });

type App = Awaited<ReturnType<typeof launchApp>>;

async function openArticle(user: App['user'], title: string) {
  await user.press(
    await screen.findByRole('button', { name: new RegExp(`^${title}`) }),
  );
  await screen.findByText(/^Saved body/);
}

const goBackToList = async (
  navigationRef: Awaited<ReturnType<typeof launchApp>>['navigationRef'],
) => {
  await act(async () => {
    navigationRef.dispatch(CommonActions.goBack());
  });
};

const savedRows = (database: DatabaseSync) =>
  database
    .prepare(
      'SELECT article_id, snapshot, saved_at FROM article_bookmarks ORDER BY article_id',
    )
    .all() as { article_id: number; snapshot: string; saved_at: number }[];

describe('the Save button', () => {
  it('shows "Save" for an article that is not bookmarked', async () => {
    const { user } = await launchApp();
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');

    const button = await saveButton();
    expect(button.props.accessibilityState).toMatchObject({ selected: false });
    expect(screen.getByText(en['news.bookmark.save'])).toBeOnTheScreen();
  });

  it('toggles to "Saved" and back, saving and removing the snapshot in SQLite', async () => {
    const { user, database } = await launchApp();
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');

    await user.press(await saveButton());
    const remove = await removeButton();
    expect(remove.props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByText(en['news.bookmark.saved'])).toBeOnTheScreen();

    const rows = savedRows(database);
    expect(rows).toHaveLength(1);
    expect(rows[0].article_id).toBe(1);
    const snapshot = JSON.parse(rows[0].snapshot);
    expect(snapshot).toMatchObject({
      id: 1,
      title: 'Fixture article 1',
      author: 'Test Author',
      categories: ['Politics'],
    });
    expect(JSON.stringify(snapshot.blocks)).toContain('Saved body 1');
    expect(rows[0].saved_at).toBeGreaterThan(0);

    await user.press(remove);
    expect(await saveButton()).toBeOnTheScreen();
    expect(savedRows(database)).toEqual([]);
  });

  it('shows the saved state when the article is reopened', async () => {
    const { user, navigationRef } = await launchApp();
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');
    await user.press(await saveButton());
    await removeButton();

    await goBackToList(navigationRef);
    await openArticle(user, 'First fixture');
    expect(await removeButton()).toBeOnTheScreen();
  });

  it('only affects the article it is on', async () => {
    const { user, navigationRef, database } = await launchApp();
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');
    await user.press(await saveButton());
    await removeButton();

    await goBackToList(navigationRef);
    await openArticle(user, 'Second fixture');
    expect(await saveButton()).toBeOnTheScreen(); // article 2 is not saved
    await user.press(await saveButton());
    await removeButton();
    expect(savedRows(database).map(row => row.article_id)).toEqual([1, 2]);

    await user.press(await removeButton()); // unsave article 2 only
    await saveButton();
    expect(savedRows(database).map(row => row.article_id)).toEqual([1]);
  });
});

describe('persistence', () => {
  it('keeps a bookmark after the app is restarted', async () => {
    const first = await launchApp();
    await first.user.press(bottomTab('News'));
    await openArticle(first.user, 'First fixture');
    await first.user.press(await saveButton());
    await removeButton();
    await act(async () => {
      screen.unmount();
    });

    // Same database file, brand-new app instance.
    const second = await launchApp({ database: first.database });
    await second.user.press(bottomTab('News'));
    await openArticle(second.user, 'First fixture');
    expect(await removeButton()).toBeOnTheScreen();
  });

  it('does not lose bookmarks when a news cache table is emptied', async () => {
    const { user, database } = await launchApp();
    database.exec(
      'CREATE TABLE news_cache (article_id INTEGER PRIMARY KEY, body TEXT)',
    );
    database.exec("INSERT INTO news_cache VALUES (1, 'cached')");
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');
    await user.press(await saveButton());
    await removeButton();

    database.exec('DELETE FROM news_cache');
    expect(savedRows(database).map(row => row.article_id)).toEqual([1]);
  });
});

describe('failures and labels', () => {
  it('says so, and stays "Save", when saving fails', async () => {
    const { user, database } = await launchApp();
    database.exec(
      "CREATE TRIGGER fail_insert BEFORE INSERT ON article_bookmarks BEGIN SELECT RAISE(ABORT, 'disk full'); END",
    );
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');

    await user.press(await saveButton());
    expect(
      await screen.findByText(en['news.bookmark.error.save']),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/disk full/)).toBeNull();
    expect(await saveButton()).toBeOnTheScreen();
    expect(savedRows(database)).toEqual([]);

    // Once the problem is gone, tapping again works and clears the message.
    database.exec('DROP TRIGGER fail_insert');
    await user.press(await saveButton());
    expect(await removeButton()).toBeOnTheScreen();
    expect(screen.queryByText(en['news.bookmark.error.save'])).toBeNull();
  });

  it('says so, and stays "Saved", when removing fails', async () => {
    const { user, database } = await launchApp();
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');
    await user.press(await saveButton());
    await removeButton();
    database.exec(
      "CREATE TRIGGER fail_delete BEFORE DELETE ON article_bookmarks BEGIN SELECT RAISE(ABORT, 'locked'); END",
    );

    await user.press(await removeButton());
    expect(
      await screen.findByText(en['news.bookmark.error.remove']),
    ).toBeOnTheScreen();
    expect(await removeButton()).toBeOnTheScreen();
    expect(savedRows(database)).toHaveLength(1);
  });

  it('shows the button and its messages in Nepali', async () => {
    const { user, database } = await launchApp();
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');
    await user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(await screen.findByText(np['news.bookmark.save'])).toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: np['news.bookmark.saveLabel'] }),
    );
    expect(
      await screen.findByText(np['news.bookmark.saved']),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: np['news.bookmark.removeLabel'] }),
    ).toBeOnTheScreen();

    database.exec(
      "CREATE TRIGGER fail_delete BEFORE DELETE ON article_bookmarks BEGIN SELECT RAISE(ABORT, 'locked'); END",
    );
    await user.press(
      screen.getByRole('button', { name: np['news.bookmark.removeLabel'] }),
    );
    expect(
      await screen.findByText(np['news.bookmark.error.remove']),
    ).toBeOnTheScreen();
  });

  it('keeps the four tabs and the News stack as they were', async () => {
    const { user, navigationRef } = await launchApp();
    await user.press(bottomTab('News'));
    await openArticle(user, 'First fixture');
    await user.press(await saveButton());
    await removeButton();

    expect(navigationRef.getCurrentRoute()?.name).toBe('ArticleDetail');
    expect(
      screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
    ).toHaveLength(4);
  });
});
