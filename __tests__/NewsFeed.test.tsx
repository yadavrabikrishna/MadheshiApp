/**
 * News Feed (Issue #88): loading, error + retry, empty, cards, missing images,
 * pull-to-refresh and pagination, on the real app with a FAKE WordPress API
 * (`installFakeWordPress`) serving test fixtures. Nothing here touches the real
 * network or the Android device.
 */
import { StyleSheet } from 'react-native';
import { act, screen, waitFor } from '@testing-library/react-native';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import {
  installFakeWordPress,
  makeWordPressPost,
  makeWordPressPosts,
  type FakeWordPressReply,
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

afterEach(() => jest.restoreAllMocks());

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

/** Opens the News tab and returns the user. */
async function openNews() {
  const { user, navigationRef } = await launchApp();
  await user.press(bottomTab('News'));
  return { user, navigationRef };
}

const card = (title: string) =>
  screen.findByRole('button', { name: new RegExp(`^${title}`) });

const feedList = () => screen.getByTestId('news-feed-list');
const images = () => screen.queryAllByTestId('news-card-image');

describe('loading and content', () => {
  it('shows a loading state until the first page arrives', async () => {
    let release: (reply: FakeWordPressReply) => void = () => {};
    const pending = new Promise<FakeWordPressReply>(resolve => {
      release = resolve;
    });
    installFakeWordPress(() => pending);

    await openNews();
    expect(await screen.findByText(en['news.feed.loading'])).toBeOnTheScreen();

    await act(async () => {
      release({
        body: [makeWordPressPost(1, { title: 'Loaded headline' })],
        totalPages: 1,
      });
    });
    expect(await card('Loaded headline')).toBeOnTheScreen();
    expect(screen.queryByText(en['news.feed.loading'])).toBeNull();
  });

  it('shows title, date, excerpt and featured image on a card', async () => {
    installFakeWordPress(() => ({
      body: [
        makeWordPressPost(9, {
          title: 'मधेश &#8211; समाचार',
          excerpt: '<p>यो सार हो&hellip;</p>',
          date: '2026-11-20T09:30:00',
          imageUrl: 'https://example.test/images/nine.jpg',
        }),
      ],
      totalPages: 1,
    }));
    await openNews();

    // The WordPress text is shown as published (decoded, never translated).
    expect(await screen.findByText('मधेश – समाचार')).toBeOnTheScreen();
    expect(screen.getByText('यो सार हो…')).toBeOnTheScreen();
    expect(screen.getByText('Nov 20, 2026')).toBeOnTheScreen();
    const uris = images().map(
      image => (image.props.source as { uri: string }).uri,
    );
    expect(uris).toContain('https://example.test/images/nine.jpg');
  });

  it('shows a placeholder, not a broken image, when a post has no image', async () => {
    installFakeWordPress(() => ({
      body: [makeWordPressPost(3, { title: 'No picture', imageUrl: null })],
      totalPages: 1,
    }));
    await openNews();

    await card('No picture');
    expect(screen.getByTestId('news-card-image-placeholder')).toBeOnTheScreen();
    expect(images()).toHaveLength(0);
  });

  it('falls back to the placeholder when the image fails to load', async () => {
    installFakeWordPress(() => ({
      body: [makeWordPressPost(4, { title: 'Broken picture' })],
      totalPages: 1,
    }));
    await openNews();
    await card('Broken picture');

    await act(async () => {
      images()[0].props.onError();
    });
    expect(screen.getByTestId('news-card-image-placeholder')).toBeOnTheScreen();
    expect(images()).toHaveLength(0);
  });

  it('shows the date in Nepali digits when the language is Nepali', async () => {
    installFakeWordPress(() => ({
      body: [makeWordPressPost(5, { title: 'Dated post' })],
      totalPages: 1,
    }));
    const { user } = await openNews();
    await card('Dated post');
    await user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    const date = await screen.findByText(/[०-९]/);
    expect(date).toBeOnTheScreen();
    expect(screen.getByText('Dated post')).toBeOnTheScreen();
  });

  it('uses the dark theme colours for cards', async () => {
    installFakeWordPress(() => ({
      body: [makeWordPressPost(6, { title: 'Themed post' })],
      totalPages: 1,
    }));
    const { user } = await openNews();
    const lightCard = await card('Themed post');
    expect(StyleSheet.flatten(lightCard.props.style).backgroundColor).toBe(
      appColors.light.surface,
    );

    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    const darkCard = await card('Themed post');
    expect(StyleSheet.flatten(darkCard.props.style).backgroundColor).toBe(
      appColors.dark.surface,
    );
  });
});

describe('error, retry and empty states', () => {
  it('shows a network error with a working retry, never the raw error text', async () => {
    let online = false;
    const fetchMock = installFakeWordPress(() =>
      online
        ? {
            body: [makeWordPressPost(1, { title: 'Back online' })],
            totalPages: 1,
          }
        : 'network-error',
    );
    const { user } = await openNews();

    expect(
      await screen.findByText(en['news.feed.error.title']),
    ).toBeOnTheScreen();
    expect(screen.getByText(en['news.feed.error.network'])).toBeOnTheScreen();
    expect(screen.queryByText(/Network request failed/)).toBeNull();

    online = true;
    const callsBefore = fetchMock.mock.calls.length;
    await user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await card('Back online')).toBeOnTheScreen();
    expect(fetchMock.mock.calls.length).toBeGreaterThan(callsBefore);
    expect(screen.queryByText(en['news.feed.error.title'])).toBeNull();
  });

  it('shows a server error message for an HTTP failure', async () => {
    installFakeWordPress(() => ({ status: 503, body: { code: 'down' } }));
    await openNews();

    expect(
      await screen.findByText(en['news.feed.error.server']),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/503/)).toBeNull();
  });

  it('shows the error in Nepali', async () => {
    installFakeWordPress(() => 'network-error');
    const { user } = await openNews();
    await screen.findByText(en['news.feed.error.title']);
    await user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(
      await screen.findByText(np['news.feed.error.title']),
    ).toBeOnTheScreen();
    expect(screen.getByText(np['news.feed.error.network'])).toBeOnTheScreen();
  });

  it('shows an empty state when there are no posts', async () => {
    installFakeWordPress(() => ({ body: [], totalPages: 0 }));
    await openNews();

    expect(
      await screen.findByText(en['news.feed.empty.title']),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(en['news.feed.empty.description']),
    ).toBeOnTheScreen();
  });
});

describe('pull-to-refresh', () => {
  it('reloads the feed and shows the new posts', async () => {
    let posts = [makeWordPressPost(1, { title: 'Old headline' })];
    const fetchMock = installFakeWordPress(() => ({
      body: posts,
      totalPages: 1,
    }));
    await openNews();
    await card('Old headline');

    posts = [
      makeWordPressPost(2, { title: 'Fresh headline' }),
      makeWordPressPost(1, { title: 'Old headline' }),
    ];
    const callsBefore = fetchMock.mock.calls.length;
    await act(async () => {
      feedList().props.refreshControl.props.onRefresh();
    });

    expect(await card('Fresh headline')).toBeOnTheScreen();
    expect(fetchMock.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it('keeps the posts on screen when a refresh fails', async () => {
    let fail = false;
    installFakeWordPress(() =>
      fail
        ? 'network-error'
        : {
            body: [makeWordPressPost(1, { title: 'Kept headline' })],
            totalPages: 1,
          },
    );
    await openNews();
    await card('Kept headline');

    fail = true;
    await act(async () => {
      feedList().props.refreshControl.props.onRefresh();
    });
    await waitFor(() =>
      expect(feedList().props.refreshControl.props.refreshing).toBe(false),
    );
    expect(await card('Kept headline')).toBeOnTheScreen();
    expect(screen.queryByText(en['news.feed.error.title'])).toBeNull();
  });
});

describe('pagination', () => {
  const pages: Record<number, ReturnType<typeof makeWordPressPosts>> = {
    1: makeWordPressPosts(100, 8),
    2: [
      // 107 was also on page 1 (a new post pushed it down): shown once.
      makeWordPressPost(107, { title: 'Test headline 107' }),
      makeWordPressPost(300, { title: 'Second page headline' }),
    ],
  };

  it('loads the next page at the end of the list and stops after the last page', async () => {
    const fetchMock = installFakeWordPress(({ page }) => ({
      body: pages[page] ?? [],
      totalPages: 2,
    }));
    // The News screen also asks for categories; only post requests count here.
    const postRequests = () =>
      fetchMock.mock.calls.filter(call =>
        new URL((call[0] as Request).url).pathname.endsWith('/posts'),
      );
    await openNews();
    await card('Test headline 100');
    expect(postRequests()).toHaveLength(1);

    await act(async () => {
      feedList().props.onEndReached();
    });
    expect(await card('Second page headline')).toBeOnTheScreen();
    expect(postRequests()).toHaveLength(2);
    const secondUrl = new URL((postRequests()[1][0] as Request).url);
    expect(secondUrl.searchParams.get('page')).toBe('2');
    // A post that appears on two pages is listed once.
    expect(screen.getAllByText('Test headline 107')).toHaveLength(1);
    expect(screen.getByText(en['news.feed.endOfFeed'])).toBeOnTheScreen();

    // Already on the last page: reaching the end again requests nothing.
    await act(async () => {
      feedList().props.onEndReached();
    });
    expect(postRequests()).toHaveLength(2);
  });

  it('shows a loading indicator while the next page loads', async () => {
    let release: (reply: FakeWordPressReply) => void = () => {};
    installFakeWordPress(({ page }) =>
      page === 1
        ? { body: pages[1], totalPages: 2 }
        : new Promise<FakeWordPressReply>(resolve => {
            release = resolve;
          }),
    );
    await openNews();
    await card('Test headline 100');

    await act(async () => {
      feedList().props.onEndReached();
    });
    expect(
      await screen.findByText(en['news.feed.loadingMore']),
    ).toBeOnTheScreen();

    await act(async () => {
      release({ body: pages[2], totalPages: 2 });
    });
    expect(await card('Second page headline')).toBeOnTheScreen();
    expect(screen.queryByText(en['news.feed.loadingMore'])).toBeNull();
  });

  it('keeps the loaded posts when the next page fails, and retries it', async () => {
    let failPageTwo = true;
    installFakeWordPress(({ page }) =>
      page === 2 && failPageTwo
        ? 'network-error'
        : { body: pages[page] ?? [], totalPages: 2 },
    );
    const { user } = await openNews();
    await card('Test headline 100');

    await act(async () => {
      feedList().props.onEndReached();
    });
    expect(
      await screen.findByText(en['news.feed.loadMoreFailed']),
    ).toBeOnTheScreen();
    expect(await card('Test headline 100')).toBeOnTheScreen();
    // The full-screen error is only for a failed FIRST load.
    expect(screen.queryByText(en['news.feed.error.title'])).toBeNull();

    failPageTwo = false;
    await user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await card('Second page headline')).toBeOnTheScreen();
    expect(screen.queryByText(en['news.feed.loadMoreFailed'])).toBeNull();
  });
});
