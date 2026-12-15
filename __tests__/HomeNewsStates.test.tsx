/**
 * Issue #107: Home news states. Featured News owns the status for all of Home
 * (Latest News stays silent), so each state has ONE message and ONE Retry. The
 * feed and offline cache are the existing ones; a fake WordPress API and a Node
 * SQLite database stand in for the network and the device.
 */
import { act, screen, waitFor, within } from '@testing-library/react-native';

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

type App = Awaited<ReturnType<typeof launchApp>>;

let mode: 'online' | 'offline' | 'down';
let feed: ReturnType<typeof makeWordPressPost>[];

const FEATURED = 'ताजा मुख्य समाचार';

beforeEach(() => {
  mode = 'online';
  feed = [
    makeWordPressPost(30, { title: FEATURED }),
    makeWordPressPost(20, { title: 'Second headline' }),
    makeWordPressPost(10, { title: 'Third headline' }),
    makeWordPressPost(9, { title: 'Fourth headline' }),
    // The first four posts are featured; this one is the first Latest News preview.
    makeWordPressPost(8, { title: 'Fifth headline' }),
  ];
  installFakeWordPress((): FakeWordPressReply => {
    if (mode === 'offline') {
      return 'network-error';
    }
    if (mode === 'down') {
      return {
        status: 503,
        body: { code: 'internal-details', message: 'SQLSTATE[HY000] boom' },
      };
    }
    return { body: feed, totalPages: 1 };
  });
});

afterEach(() => jest.restoreAllMocks());

const featuredCard = () =>
  screen.findByRole('button', { name: new RegExp(`^${FEATURED}`) });
const notice = () => screen.queryByTestId('news-state-cached-notice');
const retryButtons = () =>
  screen.queryAllByRole('button', { name: en['news.feed.retry'] });

/** Run once online so the feed is stored, then restart on the same database. */
async function restartWithCache(nextMode: typeof mode) {
  const first = await launchApp();
  await featuredCard();
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 50));
  });
  await act(async () => {
    screen.unmount();
  });
  mode = nextMode;
  return launchApp({ database: first.database });
}

async function chooseNepali(user: App['user']) {
  await user.press(
    screen.getByRole('button', { name: en['header.changeLanguage'] }),
  );
  await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
}

describe('fresh data', () => {
  it('shows the featured card and previews with no notice, skeleton or Retry', async () => {
    await launchApp();
    await featuredCard();
    expect(await screen.findByTestId('news-preview-8')).toBeOnTheScreen();
    expect(notice()).toBeNull();
    expect(screen.queryByTestId('news-state-skeleton')).toBeNull();
    expect(retryButtons()).toHaveLength(0);
  });
});

describe('cache fallback', () => {
  it('shows the saved articles with one notice and one Retry when offline', async () => {
    await restartWithCache('offline');
    expect(await featuredCard()).toBeOnTheScreen();
    expect(await screen.findByTestId('news-preview-8')).toBeOnTheScreen();
    await waitFor(() => expect(notice()).not.toBeNull());
    expect(
      within(notice()!).getByText(en['news.feed.cachedNotice']),
    ).toBeOnTheScreen();
    // One message and one Retry for the whole Home, not one per section.
    expect(screen.getAllByText(en['news.feed.cachedNotice'])).toHaveLength(1);
    expect(retryButtons()).toHaveLength(1);
    expect(screen.queryByText(en['news.feed.error.title'])).toBeNull();
    expect(
      within(screen.getByTestId('home-section-latestNews')).queryByRole(
        'button',
        { name: en['news.feed.retry'] },
      ),
    ).toBeNull();
  });

  it('also falls back to the saved articles when the server fails, without raw error text', async () => {
    await restartWithCache('down');
    expect(await featuredCard()).toBeOnTheScreen();
    await waitFor(() => expect(notice()).not.toBeNull());
    expect(screen.queryByText(/SQLSTATE|internal-details|boom/)).toBeNull();
  });

  it('recovers when the connection returns: fresh data, no notice', async () => {
    const { user } = await restartWithCache('offline');
    await featuredCard();
    await waitFor(() => expect(notice()).not.toBeNull());

    mode = 'online';
    feed = [makeWordPressPost(40, { title: 'Brand new headline' }), ...feed];
    await user.press(retryButtons()[0]);
    expect(
      await screen.findByRole('button', { name: /^Brand new headline/ }),
    ).toBeOnTheScreen();
    await waitFor(() => expect(notice()).toBeNull());
    expect(retryButtons()).toHaveLength(0);
  });

  it('keeps the saved articles when a retry fails again', async () => {
    const { user } = await restartWithCache('offline');
    await featuredCard();
    await waitFor(() => expect(notice()).not.toBeNull());
    await user.press(retryButtons()[0]);
    await act(async () => {});
    expect(await featuredCard()).toBeOnTheScreen();
    await waitFor(() => expect(notice()).not.toBeNull());
  });

  it('localizes the notice and Retry while keeping the article text as published', async () => {
    const { user } = await restartWithCache('offline');
    await featuredCard();
    await waitFor(() => expect(notice()).not.toBeNull());
    await chooseNepali(user);
    expect(screen.getByText(np['news.feed.cachedNotice'])).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: np['news.feed.retry'] }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: new RegExp(`^${FEATURED}`) }),
    ).toBeOnTheScreen();
  });
});

describe('no data and no cache', () => {
  it('shows a friendly offline message with one Retry, and recovers', async () => {
    mode = 'offline';
    const { user } = await launchApp();
    expect(
      await screen.findByText(en['news.feed.error.title']),
    ).toBeOnTheScreen();
    expect(screen.getByText(en['news.feed.error.network'])).toBeOnTheScreen();
    expect(retryButtons()).toHaveLength(1);
    expect(notice()).toBeNull();
    expect(screen.queryByText(en['home.sections.latestNews'])).toBeNull();

    mode = 'online';
    await user.press(retryButtons()[0]);
    expect(await featuredCard()).toBeOnTheScreen();
    expect(screen.queryByTestId('news-state-error')).toBeNull();
  });

  it('shows the server message (not the raw error) when the service is down', async () => {
    mode = 'down';
    await launchApp();
    expect(
      await screen.findByText(en['news.feed.error.server']),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/SQLSTATE|internal-details|boom/)).toBeNull();
  });

  it('shows the Nepali error message and Retry', async () => {
    mode = 'offline';
    const { user } = await launchApp();
    await screen.findByText(en['news.feed.error.title']);
    await chooseNepali(user);
    expect(screen.getByText(np['news.feed.error.title'])).toBeOnTheScreen();
    expect(screen.getByText(np['news.feed.error.network'])).toBeOnTheScreen();
  });
});

describe('Quick Tools stay usable in every state', () => {
  it.each(['online', 'offline', 'down'] as const)(
    'opens a Quick Tool while the news is %s',
    async state => {
      mode = state;
      const { user, navigationRef } = await launchApp();
      await user.press(screen.getByTestId('quick-tool-saved'));
      expect(navigationRef.getCurrentRoute()?.name).toBe('SavedArticles');
    },
  );

  it('keeps the greeting and Quick Tools visible while the news is loading', async () => {
    installFakeWordPress(() => new Promise<FakeWordPressReply>(() => {}));
    await launchApp();
    expect(await screen.findByTestId('news-state-skeleton')).toBeOnTheScreen();
    expect(screen.getByTestId('home-greeting')).toBeOnTheScreen();
    expect(screen.getByTestId('quick-tool-interest')).toBeOnTheScreen();
  });
});
