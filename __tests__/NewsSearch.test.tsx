/**
 * News categories and search (Issue #166) on the real app, with a Node SQLite
 * database and a FAKE WordPress API that can be switched offline.
 */
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { DatabaseSync } from 'node:sqlite';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import {
  installFakeWordPress,
  makeWordPressPost,
  type FakeWordPressReply,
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

const FEED = [
  makeWordPressPost(2, { title: 'Election results', categoryIds: [6] }),
  makeWordPressPost(1, { title: 'Flood in Bara', categoryIds: [5] }),
];
const category = (id: number, name: string) => ({
  id,
  name,
  slug: name.toLowerCase(),
  parent: 0,
  count: 40,
});
const CATEGORIES = [category(5, 'Environment'), category(6, 'Politics')];

let mode: 'online' | 'offline' | 'down';
let categoriesReply: FakeWordPressReply | null;
/** A search term whose answer waits for `release`. */
let held: { search: string; until: Promise<void> } | null;
let fetchMock: jest.SpyInstance;

const failure = (): FakeWordPressReply | null => {
  if (mode === 'offline') {
    return 'network-error';
  }
  return mode === 'down' ? { status: 503, body: {} } : null;
};

beforeEach(() => {
  mode = 'online';
  categoriesReply = null;
  held = null;
  fetchMock = installFakeWordPress(
    async ({ url, page }) => {
      const search = url.searchParams.get('search');
      const id = url.searchParams.get('categories');
      if (held && search === held.search) {
        await held.until;
      }
      const failed = failure();
      if (failed) {
        return failed;
      }
      if (search === null && id === null) {
        return { body: FEED, totalPages: 1 };
      }
      if (search === 'nothing') {
        return { body: [], totalPages: 0 };
      }
      const title = `Server ${search ?? 'all'} ${id ?? 'any'} page ${page}`;
      return {
        body: [
          makeWordPressPost(100 + page + (search?.length ?? 0), { title }),
        ],
        totalPages: 2,
      };
    },
    () => categoriesReply ?? failure() ?? { body: CATEGORIES, totalPages: 1 },
  );
});

afterEach(() => jest.restoreAllMocks());

type App = Awaited<ReturnType<typeof launchApp>>;

const bottomTab = () => screen.getByRole('button', { name: /^News, tab/ });
const card = (title: string) =>
  screen.findByRole('button', { name: new RegExp(`^${title}`) });
const noCard = (title: string) =>
  expect(
    screen.queryByRole('button', { name: new RegExp(`^${title}`) }),
  ).toBeNull();
const chip = (name: string) => screen.findByRole('radio', { name });
const box = () => screen.getByLabelText(en['news.search.label']);
const type = (text: string) => fireEvent.changeText(box(), text);
const list = () => screen.getByTestId('news-feed-list');
const params = () =>
  fetchMock.mock.calls
    .map(call => new URL((call[0] as Request).url))
    .filter(url => url.pathname.endsWith('/posts'))
    .map(url => url.searchParams);
const filtered = () =>
  params().filter(p => p.has('search') || p.has('categories'));
const count = (database: DatabaseSync, table: string) =>
  (
    database.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as {
      n: number;
    }
  ).n;
const pause = (ms = 100) =>
  act(async () => new Promise(resolve => setTimeout(resolve, ms)));

async function openNews(database?: DatabaseSync): Promise<App> {
  const app = await launchApp({ database });
  await app.user.press(bottomTab());
  return app;
}

/** Browse online so feed and categories are stored, then restart. */
async function cacheThenRestart(next: typeof mode) {
  const first = await openNews();
  await card('Election results');
  await chip('Politics');
  await waitFor(() => {
    expect(count(first.database, 'news_feed_cache')).toBe(2);
    expect(count(first.database, 'news_category_cache')).toBe(2);
  });
  await act(async () => {
    screen.unmount();
  });
  mode = next;
  fetchMock.mock.calls.length = 0;
  return openNews(first.database);
}

describe('online', () => {
  it('starts on All and filters by category and search together', async () => {
    const app = await openNews();
    await card('Election results');
    expect(await chip(en['news.categories.all'])).toBeSelected();

    await app.user.press(await chip('Environment'));
    expect(await card('Server all 5 page 1')).toBeOnTheScreen();
    noCard('Election results');

    await type('rain');
    expect(await card('Server rain 5 page 1')).toBeOnTheScreen();
    expect(await chip('Environment')).toBeSelected();
    expect(filtered().map(p => p.toString())).toHaveLength(2);

    await fireEvent.press(screen.getByLabelText(en['news.search.clear']));
    expect(await card('Server all 5 page 1')).toBeOnTheScreen();

    await app.user.press(await chip(en['news.categories.all']));
    expect(await card('Election results')).toBeOnTheScreen();
  });

  it('loads more with the filters and restarts at page 1 after a change', async () => {
    const app = await openNews();
    await app.user.press(await chip('Environment'));
    await card('Server all 5 page 1');
    await fireEvent(list(), 'endReached');
    expect(await card('Server all 5 page 2')).toBeOnTheScreen();

    await app.user.press(await chip('Politics'));
    await card('Server all 6 page 1');
    await app.user.press(await chip('Environment'));
    await card('Server all 5 page 1');
    await pause();
    noCard('Server all 5 page 2');
    expect(filtered().at(-1)?.get('page')).toBe('1');
  });

  it('never shows a late answer for an older search', async () => {
    let release = () => {};
    held = {
      search: 'slow',
      until: new Promise<void>(resolve => {
        release = resolve;
      }),
    };
    await openNews();
    await card('Election results');
    await type('slow');
    await waitFor(() => expect(filtered()).toHaveLength(1));
    noCard('Election results');
    expect(screen.getByText(en['news.feed.loading'])).toBeOnTheScreen();

    await type('quick');
    await card('Server quick any page 1');
    await act(async () => release());
    await pause();
    expect(await card('Server quick any page 1')).toBeOnTheScreen();
    noCard('Server slow');
  });

  it('says when nothing matches', async () => {
    await openNews();
    await type('nothing');
    expect(
      await screen.findByText(en['news.search.empty.title']),
    ).toBeOnTheScreen();
  });

  it('shows a server error with retry, not offline results', async () => {
    const app = await openNews();
    await card('Election results');
    mode = 'down';
    await type('flood');
    expect(
      await screen.findByText(en['news.feed.error.server']),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('news-offline-results')).toBeNull();

    mode = 'online';
    await app.user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await card('Server flood any page 1')).toBeOnTheScreen();
  });

  it('never stores search results as the saved feed', async () => {
    const app = await openNews();
    await card('Election results');
    await waitFor(() => expect(count(app.database, 'news_feed_cache')).toBe(2));
    await type('rain');
    await card('Server rain any page 1');
    await pause();
    const rows = app.database
      .prepare('SELECT post_id FROM news_feed_cache ORDER BY position')
      .all() as { post_id: number }[];
    expect(rows.map(row => row.post_id)).toEqual([2, 1]);
  });
});

describe('returning to All', () => {
  it('keeps the saved feed as the latest news', async () => {
    const app = await openNews();
    await card('Election results');
    await app.user.press(await chip('Environment'));
    await card('Server all 5 page 1');
    await app.user.press(await chip(en['news.categories.all']));
    await card('Election results');
    await pause();
    const rows = app.database
      .prepare('SELECT post_id FROM news_feed_cache ORDER BY position')
      .all() as { post_id: number }[];
    expect(rows.map(row => row.post_id)).toEqual([2, 1]);
  });
});

describe('offline', () => {
  it('filters the saved feed and stops asking the server', async () => {
    const app = await cacheThenRestart('offline');
    await card('Election results');
    await app.user.press(await chip('Environment'));
    expect(await screen.findByTestId('news-offline-results')).toBeOnTheScreen();
    expect(await card('Flood in Bara')).toBeOnTheScreen();
    noCard('Election results');
    await pause();
    // The latest news already failed, so nothing more is asked.
    expect(filtered()).toHaveLength(0);

    await type('bara');
    await pause(600);
    expect(await card('Flood in Bara')).toBeOnTheScreen();
    await type('election');
    expect(
      await screen.findByText(en['news.search.offlineEmpty.title']),
    ).toBeOnTheScreen();
    await app.user.press(await chip('Politics'));
    expect(await card('Election results')).toBeOnTheScreen();
    expect(filtered()).toHaveLength(0);
  });

  it('makes one failing request when the connection drops mid-session', async () => {
    const app = await openNews();
    await card('Election results');
    await chip('Politics');
    mode = 'offline';
    await app.user.press(await chip('Environment'));
    await screen.findByTestId('news-offline-results');
    await type('flood');
    await pause(600);
    expect(await card('Flood in Bara')).toBeOnTheScreen();
    expect(filtered()).toHaveLength(1);
  });

  it('asks the server again on retry once back online', async () => {
    const app = await cacheThenRestart('offline');
    await app.user.press(await chip('Environment'));
    await screen.findByTestId('news-offline-results');

    await app.user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    await pause();
    expect(screen.getByTestId('news-offline-results')).toBeOnTheScreen();
    expect(filtered()).toHaveLength(1);

    mode = 'online';
    await app.user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await card('Server all 5 page 1')).toBeOnTheScreen();
    expect(screen.queryByTestId('news-offline-results')).toBeNull();
  });
});

describe('categories', () => {
  it.each(['offline', 'down'] as const)(
    'stay available from storage when WordPress is %s',
    async next => {
      const app = await cacheThenRestart(next);
      expect(await chip('Politics')).toBeOnTheScreen();
      await pause();
      expect(count(app.database, 'news_category_cache')).toBe(2);
    },
  );

  it('keeps the stored list when a refresh is only partly answered', async () => {
    const app = await cacheThenRestart('online');
    await chip('Politics');
    categoriesReply = { html: '<p>Blocked</p>' };
    await act(async () => {
      list().props.refreshControl.props.onRefresh();
    });
    await pause();
    expect(await chip('Politics')).toBeOnTheScreen();
    expect(count(app.database, 'news_category_cache')).toBe(2);
  });

  it('offers a retry when none can be loaded', async () => {
    categoriesReply = { status: 500, body: {} };
    const app = await openNews();
    expect(
      await screen.findByText(en['news.categories.error']),
    ).toBeOnTheScreen();

    categoriesReply = null;
    await app.user.press(
      screen.getByRole('button', { name: en['news.categories.retry'] }),
    );
    expect(await chip('Politics')).toBeOnTheScreen();
  });

  it('labels the controls in Nepali and leaves names as published', async () => {
    const app = await openNews();
    await chip('Politics');
    await app.user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await app.user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    expect(
      await screen.findByLabelText(np['news.search.label']),
    ).toBeOnTheScreen();
    expect(await chip(np['news.categories.all'])).toBeOnTheScreen();
    expect(await chip('Politics')).toBeOnTheScreen();
  });
});
