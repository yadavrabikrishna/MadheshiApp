/**
 * Offline News (Issue #100) on the real app: the feed and opened articles are
 * cached in SQLite and shown when the device is offline or WordPress fails, and
 * bookmarks stay independent of that cache. A real Node SQLite database stands in
 * for the device's, and a FAKE WordPress API can be switched offline.
 */
import { act, screen, waitFor } from '@testing-library/react-native';
import type { DatabaseSync } from 'node:sqlite';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import {
  installFakeWordPress,
  makeWordPressArticle,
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

type App = Awaited<ReturnType<typeof launchApp>>;

let mode: 'online' | 'offline' | 'down';
let fetchMock: jest.SpyInstance;

const FEED = [
  makeWordPressPost(2, { title: 'Second headline' }),
  makeWordPressPost(1, { title: 'First headline' }),
];

beforeEach(() => {
  mode = 'online';
  fetchMock = installFakeWordPress(({ postId }): FakeWordPressReply => {
    if (mode === 'offline') {
      return 'network-error';
    }
    if (mode === 'down') {
      return { status: 503, body: { code: 'down' } };
    }
    return postId === null
      ? { body: FEED, totalPages: 1 }
      : {
          body: makeWordPressArticle(postId, {
            title: `Live article ${postId}`,
            contentHtml: `<p>Stored body ${postId}</p>`,
            acf: {
              source_name: 'दावानल संवाददाता',
              source_url: 'https://dawanal.com/2026/12/08/21140/',
            },
          }),
        };
  });
});

afterEach(() => jest.restoreAllMocks());

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });
const card = (title: string) =>
  screen.findByRole('button', { name: new RegExp(`^${title}`) });
const feedList = () => screen.getByTestId('news-feed-list');
const cachedNotice = () => screen.queryByTestId('news-cached-notice');
const count = (database: DatabaseSync, table: string) =>
  (
    database.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as {
      n: number;
    }
  ).n;
const requests = (kind: 'feed' | 'article') =>
  fetchMock.mock.calls.filter(call => {
    const path = new URL((call[0] as Request).url).pathname;
    return kind === 'article'
      ? /\/posts\/\d+$/.test(path)
      : /\/posts$/.test(path);
  });

async function openNews(user: App['user']) {
  await user.press(bottomTab('News'));
}

/**
 * Restart the app on the same database. Home fetches the feed as soon as the app
 * starts, so the network state for that first request is chosen HERE, before launch.
 */
async function restart(app: App, nextMode: typeof mode = 'online') {
  await act(async () => {
    screen.unmount();
  });
  mode = nextMode;
  return launchApp({ database: app.database });
}

/** Browse online once so the feed is cached; returns the running app. */
async function cacheFeed() {
  const first = await launchApp();
  await openNews(first.user);
  await card('Second headline');
  await waitFor(() => expect(count(first.database, 'news_feed_cache')).toBe(2));
  return first;
}

/** Cache the feed online, then restart with the given network state. */
async function cacheFeedThenRestart(nextMode: typeof mode = 'online') {
  return restart(await cacheFeed(), nextMode);
}

describe('successful fetch updates the cache', () => {
  it('stores the feed in SQLite in feed order', async () => {
    const app = await launchApp();
    await openNews(app.user);
    await card('Second headline');
    await waitFor(() => expect(count(app.database, 'news_feed_cache')).toBe(2));
    const rows = app.database
      .prepare('SELECT post_id FROM news_feed_cache ORDER BY position')
      .all() as { post_id: number }[];
    expect(rows.map(row => row.post_id)).toEqual([2, 1]);
    expect(cachedNotice()).toBeNull(); // live data: no cached notice
  });

  it('a later fetch replaces the stored feed', async () => {
    const app = await launchApp();
    await openNews(app.user);
    await card('Second headline');
    await waitFor(() => expect(count(app.database, 'news_feed_cache')).toBe(2));

    FEED.unshift(makeWordPressPost(3, { title: 'Third headline' }));
    try {
      await act(async () => {
        feedList().props.refreshControl.props.onRefresh();
      });
      await card('Third headline');
      await waitFor(() =>
        expect(count(app.database, 'news_feed_cache')).toBe(3),
      );
    } finally {
      FEED.shift();
    }
  });

  it('caches an article when it is opened', async () => {
    const app = await launchApp();
    await openNews(app.user);
    await app.user.press(await card('Second headline'));
    await screen.findByText('Stored body 2');
    await waitFor(() =>
      expect(count(app.database, 'news_article_cache')).toBe(1),
    );
  });
});

describe('offline startup with cached data', () => {
  it('shows the cached feed, with a notice, when the app starts offline', async () => {
    const app = await cacheFeedThenRestart('offline');
    await openNews(app.user);

    expect(await card('Second headline')).toBeOnTheScreen();
    expect(await card('First headline')).toBeOnTheScreen();
    await waitFor(() => expect(cachedNotice()).toBeOnTheScreen());
    expect(screen.getByText(en['news.feed.cachedNotice'])).toBeOnTheScreen();
    expect(screen.queryByText(en['news.feed.error.title'])).toBeNull();
    expect(
      screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
    ).toHaveLength(4);
  });

  it('shows the cached feed with no notice while the first request is still running', async () => {
    const first = await cacheFeed();
    let release: () => void = () => {};
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    await act(async () => {
      screen.unmount();
    });
    installFakeWordPress(async () => {
      await gate;
      return { body: FEED, totalPages: 1 };
    });
    const app = await launchApp({ database: first.database });
    await openNews(app.user);

    expect(await card('Second headline')).toBeOnTheScreen();
    expect(cachedNotice()).toBeNull();
    await act(async () => release());
  });

  it('does not try to load more pages from the cached copy', async () => {
    const app = await cacheFeedThenRestart('offline');
    await openNews(app.user);
    await waitFor(() => expect(cachedNotice()).toBeOnTheScreen());
    const before = requests('feed').length;
    await act(async () => {
      feedList().props.onEndReached?.();
    });
    expect(requests('feed')).toHaveLength(before);
    expect(screen.getByText(en['news.feed.endOfFeed'])).toBeOnTheScreen();
  });

  it('shows the notice in Nepali', async () => {
    const app = await cacheFeedThenRestart('offline');
    await openNews(app.user);
    await waitFor(() => expect(cachedNotice()).toBeOnTheScreen());
    await app.user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await app.user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    expect(
      await screen.findByText(np['news.feed.cachedNotice']),
    ).toBeOnTheScreen();
  });

  it('goes back to live news (notice gone) when a refresh works again', async () => {
    const app = await cacheFeedThenRestart('offline');
    await openNews(app.user);
    await waitFor(() => expect(cachedNotice()).toBeOnTheScreen());

    mode = 'online';
    await act(async () => {
      feedList().props.refreshControl.props.onRefresh();
    });
    await waitFor(() => expect(cachedNotice()).toBeNull());
    expect(await card('Second headline')).toBeOnTheScreen();
  });
});

describe('request failure fallback', () => {
  it('falls back to the cached feed when WordPress answers with a server error', async () => {
    const app = await cacheFeedThenRestart('down');
    await openNews(app.user);
    expect(await card('Second headline')).toBeOnTheScreen();
    await waitFor(() => expect(cachedNotice()).toBeOnTheScreen());
    expect(screen.queryByText(en['news.feed.error.title'])).toBeNull();
  });

  it('still shows the normal error state with retry when nothing is cached', async () => {
    mode = 'offline';
    const app = await launchApp();
    await openNews(app.user);
    expect(
      await screen.findByText(en['news.feed.error.title']),
    ).toBeOnTheScreen();
    expect(cachedNotice()).toBeNull();

    mode = 'online';
    await app.user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await card('Second headline')).toBeOnTheScreen();
  });

  it('keeps the loaded posts, without the cached notice, when a refresh fails after live data', async () => {
    const app = await launchApp();
    await openNews(app.user);
    await card('Second headline');
    mode = 'offline';
    await act(async () => {
      feedList().props.refreshControl.props.onRefresh();
    });
    await waitFor(() =>
      expect(feedList().props.refreshControl.props.refreshing).toBe(false),
    );
    expect(await card('Second headline')).toBeOnTheScreen();
    expect(cachedNotice()).toBeNull();
  });
});

describe('opening cached articles offline', () => {
  it('an article opened before is readable offline from the cached feed', async () => {
    const first = await launchApp();
    await openNews(first.user);
    await first.user.press(await card('Second headline'));
    await screen.findByText('Stored body 2');
    await waitFor(() =>
      expect(count(first.database, 'news_article_cache')).toBe(1),
    );
    const app = await restart(first, 'offline');
    await openNews(app.user);
    await app.user.press(await card('Second headline'));
    expect(await screen.findByText('Stored body 2')).toBeOnTheScreen();
    expect(screen.getByText('Live article 2')).toBeOnTheScreen();
    expect(screen.queryByText(en['news.article.error.title'])).toBeNull();
  });

  it('a cached article still shows its original source, as a link, when offline (Issue #141)', async () => {
    const first = await launchApp();
    await openNews(first.user);
    await first.user.press(await card('Second headline'));
    await screen.findByText('Stored body 2');
    await waitFor(() =>
      expect(count(first.database, 'news_article_cache')).toBe(1),
    );
    const app = await restart(first, 'offline');
    await openNews(app.user);
    await app.user.press(await card('Second headline'));
    await screen.findByText('Stored body 2');

    expect(screen.getByTestId('article-meta-date')).toBeOnTheScreen();
    expect(screen.getByTestId('article-meta-source')).toHaveTextContent(
      'दावानल संवाददाता',
    );
    expect(screen.getByTestId('article-meta-author')).toHaveTextContent(
      'By Test Author',
    );
    expect(
      screen.getByRole('link', { name: 'दावानल संवाददाता' }),
    ).toBeOnTheScreen();
  });

  it('an article never opened before shows the normal offline message', async () => {
    const app = await cacheFeedThenRestart('offline');
    await openNews(app.user);
    await app.user.press(await card('First headline'));
    expect(
      await screen.findByText(en['news.article.error.title']),
    ).toBeOnTheScreen();
  });

  it('does not show a cached copy of an article WordPress says no longer exists', async () => {
    const first = await launchApp();
    await openNews(first.user);
    await first.user.press(await card('Second headline'));
    await screen.findByText('Stored body 2');
    await waitFor(() =>
      expect(count(first.database, 'news_article_cache')).toBe(1),
    );
    const app = await restart(first);

    installFakeWordPress(({ postId }) =>
      postId === null
        ? { body: FEED, totalPages: 1 }
        : { status: 404, body: { code: 'rest_post_invalid_id' } },
    );
    await openNews(app.user);
    await app.user.press(await card('Second headline'));
    expect(
      await screen.findByText(en['news.article.notFound.title']),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Stored body 2')).toBeNull();
  });
});

describe('bookmarks are independent of the cache', () => {
  async function bookmarkArticleTwo(app: App) {
    await openNews(app.user);
    await app.user.press(await card('Second headline'));
    await app.user.press(
      await screen.findByRole('button', {
        name: en['news.bookmark.saveLabel'],
      }),
    );
    await screen.findByRole('button', {
      name: en['news.bookmark.removeLabel'],
    });
    await waitFor(() =>
      expect(count(app.database, 'news_article_cache')).toBe(1),
    );
  }

  it('saved articles still open offline after the whole news cache is cleared', async () => {
    const first = await launchApp();
    await bookmarkArticleTwo(first);
    first.database.exec('DELETE FROM news_feed_cache');
    first.database.exec('DELETE FROM news_article_cache');
    const app = await restart(first, 'offline');
    await openNews(app.user);
    // Nothing cached any more: the feed shows its normal offline error ...
    expect(
      await screen.findByText(en['news.feed.error.title']),
    ).toBeOnTheScreen();
    // ... but Saved News still lists and opens the article, with no request.
    await app.user.press(
      screen.getByRole('button', { name: en['news.saved.entryLabel'] }),
    );
    await app.user.press(
      await screen.findByRole('button', { name: /^Live article 2/ }),
    );
    expect(await screen.findByText('Stored body 2')).toBeOnTheScreen();
    expect(requests('article')).toHaveLength(1); // only the original online fetch
    expect(count(app.database, 'article_bookmarks')).toBe(1);
    // The saved snapshot keeps the original source too (Issue #141).
    expect(screen.getByTestId('article-meta-source')).toHaveTextContent(
      'दावानल संवाददाता',
    );
    expect(
      screen.getByRole('link', { name: 'दावानल संवाददाता' }),
    ).toBeOnTheScreen();
  });

  it('removing a bookmark does not touch the cached feed or articles', async () => {
    const app = await launchApp();
    await bookmarkArticleTwo(app);
    await waitFor(() => expect(count(app.database, 'news_feed_cache')).toBe(2));
    await app.user.press(
      screen.getByRole('button', { name: en['news.bookmark.removeLabel'] }),
    );
    await waitFor(() =>
      expect(count(app.database, 'article_bookmarks')).toBe(0),
    );
    expect(count(app.database, 'news_feed_cache')).toBe(2);
    expect(count(app.database, 'news_article_cache')).toBe(1);
  });
});
