/**
 * Issue #104: the Featured News card on Home. It reuses the News feed (same RTK
 * Query data and offline cache), shows the LATEST suitable post with image (or the
 * placeholder), author, title and Date · Source (no category), and opens the existing Article Detail.
 * A fake WordPress API serves fixtures; a Node SQLite database stands in for the device's.
 */
import { act, screen, waitFor, within } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { en } from '../src/i18n/resources/en';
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
type Posts = ReturnType<typeof makeWordPressPost>[];

let feed: Posts;
let mode: 'online' | 'offline';
let fetchMock: jest.SpyInstance;

const NEPALI_TITLE = 'मधेशमा नयाँ विकास योजना घोषणा';

beforeEach(() => {
  mode = 'online';
  feed = [
    makeWordPressPost(30, {
      title: NEPALI_TITLE,
      date: '2026-11-25T08:00:00',
      categories: ['राजनीति', 'Other'],
      author: 'रवि यादव',
      acf: { source_name: 'दावानल', source_url: 'https://dawanal.com/p/1' },
    }),
    makeWordPressPost(20, { title: 'Older headline' }),
  ];
  fetchMock = installFakeWordPress(({ postId }): FakeWordPressReply => {
    if (mode === 'offline') {
      return 'network-error';
    }
    return postId === null
      ? { body: feed, totalPages: 1 }
      : {
          body: makeWordPressArticle(postId, {
            title: `Article ${postId}`,
            contentHtml: `<p>Full body ${postId}</p>`,
          }),
        };
  });
});

afterEach(() => jest.restoreAllMocks());

const slot = () => screen.getByTestId('home-section-featuredNews');
const featuredCard = () =>
  screen.findByRole('button', { name: new RegExp(`^${NEPALI_TITLE}`) });
const headings = () =>
  screen.getAllByRole('heading').map(node => node.props.children);

async function chooseNepali(user: App['user']) {
  await user.press(
    screen.getByRole('button', { name: en['header.changeLanguage'] }),
  );
  await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
}

describe('data selection and rendering', () => {
  it('features the latest post of the feed, with author, title and Date · Source, and no category', async () => {
    await launchApp();
    expect(await featuredCard()).toBeOnTheScreen();

    expect(screen.getByText(NEPALI_TITLE)).toBeOnTheScreen();
    // The author takes the place of the category; the category is not shown.
    expect(screen.getByTestId('news-card-author')).toHaveTextContent(
      'By रवि यादव',
    );
    expect(screen.queryByText('राजनीति')).toBeNull();
    expect(screen.queryByTestId('news-card-category')).toBeNull();
    expect(screen.getByText('Nov 25, 2026')).toBeOnTheScreen();
    // The row below the image is Date · Source only: the author is not repeated.
    const row = screen.getByTestId('news-card-meta-30');
    expect(
      within(row)
        .getAllByTestId(/-(date|source|author)$/)
        .map(node => (node.props.testID as string).split('-').pop()),
    ).toEqual(['date', 'source']);
    expect(screen.getAllByText(/रवि यादव/)).toHaveLength(1);
    // Both posts are featured, newest first.
    expect(
      within(slot())
        .getAllByTestId(/^featured-news-carousel-slot-\d+$/)
        .map(node => node.props.testID),
    ).toEqual([
      'featured-news-carousel-slot-30',
      'featured-news-carousel-slot-20',
    ]);
    expect(within(slot()).getByText('Older headline')).toBeOnTheScreen();
    expect(screen.getAllByTestId('news-card-image')).toHaveLength(2);
  });

  it('shows the Featured News section title, and the shared header stays the only page heading', async () => {
    await launchApp();
    await featuredCard();
    expect(
      within(slot()).getByRole('header', {
        name: en['home.sections.featuredNews'],
      }),
    ).toBeOnTheScreen();
    // Section titles use the app's `header` role (as Settings does); the
    // navigation title is the one `heading`.
    expect(headings()).toEqual(['Madheshi']);
  });

  it('skips a newest post that has no title and features the next suitable one', async () => {
    feed.unshift(makeWordPressPost(40, { title: '' }));
    await launchApp();
    expect(await featuredCard()).toBeOnTheScreen();
    expect(screen.queryByText(en['news.feed.untitled'])).toBeNull();
  });

  it('shows the placeholder (not a broken image) when the post has no image', async () => {
    feed[0] = makeWordPressPost(30, { title: NEPALI_TITLE, imageUrl: null });
    await launchApp();
    await featuredCard();
    expect(screen.getByTestId('news-card-image-placeholder')).toBeOnTheScreen();
    // Only the second post has an image.
    expect(screen.getAllByTestId('news-card-image')).toHaveLength(1);
  });

  it('has no author line, and still no category, when the post has no author', async () => {
    feed[0] = makeWordPressPost(30, {
      title: NEPALI_TITLE,
      categories: ['राजनीति'],
    });
    await launchApp();
    await featuredCard();
    expect(screen.queryByTestId('news-card-author')).toBeNull();
    expect(screen.queryByText('राजनीति')).toBeNull();
  });

  it('keeps the source link working and does not open the article', async () => {
    const { user, navigationRef } = await launchApp();
    await featuredCard();
    jest.mocked(Linking.openURL).mockReset().mockResolvedValue(undefined);
    await user.press(screen.getByRole('link', { name: 'दावानल' }));
    expect(Linking.openURL).toHaveBeenCalledWith('https://dawanal.com/p/1');
    expect(navigationRef.getCurrentRoute()?.name).not.toBe('ArticleDetail');
  });

  it('shows cards with no excerpt (the Latest News slot holds only compact previews)', async () => {
    await launchApp();
    await featuredCard();
    expect(screen.queryByText('Test summary 30')).toBeNull();
    // Latest News (Issue #106) shows compact previews, not featured-size cards.
    expect(
      within(screen.getByTestId('home-section-latestNews')).queryByTestId(
        'news-card-image',
      ),
    ).toBeNull();
    // Quick Tools (Issue #105) holds only its four shortcuts, never news cards.
    expect(
      screen.getAllByTestId(/^quick-tool-/).map(node => node.props.testID),
    ).toEqual([
      'quick-tool-interest',
      'quick-tool-age',
      'quick-tool-land',
      'quick-tool-saved',
    ]);
  });
});

describe('language and theme', () => {
  it('keeps the WordPress title and author exactly as published when the language changes, and localizes only the interface', async () => {
    const { user } = await launchApp();
    await featuredCard();
    await chooseNepali(user);

    expect(screen.getByText(NEPALI_TITLE)).toBeOnTheScreen();
    expect(screen.getAllByTestId('news-card-author')[0]).toHaveTextContent(
      'लेखक: रवि यादव',
    );
    // Interface text and the date are localized...
    expect(screen.getByText('विशेष समाचार')).toBeOnTheScreen();
    expect(within(slot()).getAllByText(/२०२६/)[0]).toBeOnTheScreen();
    // ...and the title is unchanged after switching back, too.
    await user.press(
      screen.getByRole('button', { name: /^(Change language|भाषा)/ }),
    );
    await user.press(screen.getByRole('radio', { name: 'English' }));
    expect(screen.getByText(NEPALI_TITLE)).toBeOnTheScreen();
  });

  it('keeps the card readable in the dark theme', async () => {
    const { user } = await launchApp();
    await featuredCard();
    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(screen.getByText(NEPALI_TITLE)).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: en['header.switchToLight'] }),
    ).toBeOnTheScreen();
  });
});

describe('navigation', () => {
  it('opens the existing Article Detail for the correct post ID, and Back goes to the News list', async () => {
    const { user, navigationRef } = await launchApp();
    await user.press(await featuredCard());

    expect(await screen.findByText('Full body 30')).toBeOnTheScreen();
    expect(navigationRef.getCurrentRoute()).toMatchObject({
      name: 'ArticleDetail',
      params: { articleId: 30 },
    });
    expect(
      screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
    ).toHaveLength(4);

    await act(async () => {
      navigationRef.goBack();
    });
    expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
  });

  it('shares the one feed request with the News tab (no second fetch for the same page)', async () => {
    const { user } = await launchApp();
    await featuredCard();
    const feedRequests = () =>
      fetchMock.mock.calls.filter(call =>
        /\/posts$/.test(new URL((call[0] as Request).url).pathname),
      );
    expect(feedRequests()).toHaveLength(1);

    await user.press(screen.getByRole('button', { name: /^News, tab/ }));
    expect(await screen.findAllByText(NEPALI_TITLE)).not.toHaveLength(0);
    expect(feedRequests()).toHaveLength(1);
  });
});

describe('loading, empty and error', () => {
  it('shows a skeleton card (no spinner text, no raw errors) while the first request runs', async () => {
    let release: (reply: FakeWordPressReply) => void = () => {};
    installFakeWordPress(
      () =>
        new Promise<FakeWordPressReply>(resolve => {
          release = resolve;
        }),
    );
    await launchApp();
    expect(await screen.findByTestId('news-state-skeleton')).toBeOnTheScreen();
    expect(
      screen.getByRole('progressbar', { name: en['news.feed.loading'] }),
    ).toBeOnTheScreen();
    // Quick Tools stay usable while the news loads.
    expect(screen.getByTestId('quick-tool-saved')).toBeOnTheScreen();

    await act(async () => release({ body: feed, totalPages: 1 }));
    expect(await featuredCard()).toBeOnTheScreen();
    expect(screen.queryByTestId('news-state-skeleton')).toBeNull();
  });

  it('shows a short message with Retry when nothing can be loaded, and recovers', async () => {
    mode = 'offline';
    const { user } = await launchApp();
    expect(
      await screen.findByText(en['news.feed.error.title']),
    ).toBeOnTheScreen();
    expect(screen.getByText(en['news.feed.error.network'])).toBeOnTheScreen();

    mode = 'online';
    await user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await featuredCard()).toBeOnTheScreen();
    expect(screen.queryByText(en['news.feed.error.title'])).toBeNull();
  });

  it('shows a friendly empty state with Try again when the feed has no posts, and recovers', async () => {
    feed = [];
    const { user } = await launchApp();
    expect(
      await screen.findByText(en['news.feed.empty.title']),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(en['home.news.empty.description']),
    ).toBeOnTheScreen();
    expect(headings()).toEqual(['Madheshi']);

    feed = [makeWordPressPost(30, { title: NEPALI_TITLE })];
    await user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await featuredCard()).toBeOnTheScreen();
    expect(screen.queryByTestId('news-state-empty')).toBeNull();
  });

  it('keeps featuring the stored article when the app starts offline', async () => {
    const first = await launchApp();
    await featuredCard();
    await waitFor(() => expect(first.database).toBeDefined());
    // Let the feed be written to SQLite, then restart with no network.
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
    });
    await act(async () => {
      screen.unmount();
    });
    mode = 'offline';
    await launchApp({ database: first.database });

    expect(await featuredCard()).toBeOnTheScreen();
    expect(screen.queryByText(en['news.feed.error.title'])).toBeNull();
  });
});

describe('carousel', () => {
  it('features at most four real posts, newest first, each once', async () => {
    feed = [30, 29, 28, 27, 26, 25].map(id =>
      makeWordPressPost(id, { title: `Headline ${id}` }),
    );
    feed.splice(2, 0, makeWordPressPost(29, { title: 'Headline 29 again' }));
    await launchApp();
    await screen.findByRole('button', { name: /^Headline 30/ });
    expect(
      within(slot())
        .getAllByTestId(/^featured-news-carousel-slot-\d+$/)
        .map(node => node.props.testID.split('-').pop()),
    ).toEqual(['30', '29', '28', '27']);
    expect(within(slot()).queryByText('Headline 26')).toBeNull();
  });

  it('opens the article of the card that was tapped', async () => {
    feed = [30, 29, 28].map(id =>
      makeWordPressPost(id, { title: `Headline ${id}` }),
    );
    const { user, navigationRef } = await launchApp();
    await user.press(
      await screen.findByRole('button', { name: /^Headline 29/ }),
    );
    expect(await screen.findByText('Full body 29')).toBeOnTheScreen();
    expect(navigationRef.getCurrentRoute()).toMatchObject({
      name: 'ArticleDetail',
      params: { articleId: 29 },
    });
  });

  it('shows a single post as a plain card with no clones or dots', async () => {
    feed = [makeWordPressPost(30, { title: NEPALI_TITLE })];
    await launchApp();
    expect(await featuredCard()).toBeOnTheScreen();
    expect(
      screen.queryByTestId('featured-news-carousel-dots', {
        includeHiddenElements: true,
      }),
    ).toBeNull();
  });
});
