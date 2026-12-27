/**
 * Issue #106: the Latest News preview on Home. It reuses the News feed (same RTK
 * Query data and offline cache), lists the posts after the featured one (at most
 * five), never repeats the featured post, and opens the existing Article Detail
 * or News list. A fake WordPress API serves fixtures.
 */
import { act, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import {
  installFakeWordPress,
  makeWordPressArticle,
  makeWordPressPost,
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

type App = Awaited<ReturnType<typeof launchApp>>;

let feed: ReturnType<typeof makeWordPressPost>[];
let mode: 'online' | 'offline';
let fetchMock: jest.SpyInstance;

const FEATURED_TITLE = 'मुख्य समाचार शीर्षक';
const NEPALI_TITLE = 'मधेशमा सडक निर्माण सुरु';

beforeEach(() => {
  mode = 'online';
  feed = [
    makeWordPressPost(70, { title: FEATURED_TITLE }),
    // Featured News shows the first four posts, so Latest News starts at the fifth.
    makeWordPressPost(69, { title: 'Featured filler 69' }),
    makeWordPressPost(68, { title: 'Featured filler 68' }),
    makeWordPressPost(67, { title: 'Featured filler 67' }),
    makeWordPressPost(60, {
      title: NEPALI_TITLE,
      date: '2026-11-25T08:00:00',
      categories: ['समाज', 'Other'],
      author: 'सुनिता साह',
      acf: { source_name: 'दावानल', source_url: 'https://dawanal.com/p/1' },
    }),
    makeWordPressPost(50, { title: 'Second preview', imageUrl: null }),
    makeWordPressPost(40, { title: 'Third preview' }),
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

const latest = () => screen.getByTestId('home-section-latestNews');
const ready = () => screen.findByTestId('news-preview-60');
const previewIds = () =>
  within(latest())
    .queryAllByTestId(/^news-preview-\d+$/)
    .map(node => node.props.testID.replace('news-preview-', ''));

async function chooseNepali(user: App['user']) {
  await user.press(
    screen.getByRole('button', { name: en['header.changeLanguage'] }),
  );
  await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
}

describe('rendering and selection', () => {
  it('lists the posts after the four featured ones, newest first, with author, title and Date · Source (no category)', async () => {
    await launchApp();
    await ready();
    expect(previewIds()).toEqual(['60', '50', '40']);
    const first = within(screen.getByTestId('news-preview-60'));
    expect(first.getByText(NEPALI_TITLE)).toBeOnTheScreen();
    expect(first.getByTestId('news-preview-author')).toHaveTextContent(
      'By सुनिता साह',
    );
    expect(first.queryByText('समाज')).toBeNull();
    expect(first.queryByTestId('news-preview-category')).toBeNull();
    expect(first.getByText('Nov 25, 2026')).toBeOnTheScreen();
    // The row below is Date · Source only: the author is not repeated there.
    expect(
      first
        .getAllByTestId(/^news-preview-meta-60-(date|source|author)$/)
        .map(node => (node.props.testID as string).split('-').pop()),
    ).toEqual(['date', 'source']);
    expect(first.getAllByText(/सुनिता साह/)).toHaveLength(1);
    expect(first.queryByText('Test summary 60')).toBeNull();
  });

  it('shows the Latest News heading after Quick Tools, under the app heading rules', async () => {
    await launchApp();
    await ready();
    expect(
      within(latest()).getByRole('header', {
        name: en['home.sections.latestNews'],
      }),
    ).toBeOnTheScreen();
    expect(
      screen.getAllByRole('heading').map(node => node.props.children),
    ).toEqual(['Madheshi']);
  });

  it('never repeats the featured post in Latest News', async () => {
    await launchApp();
    await ready();
    expect(within(latest()).queryByText(FEATURED_TITLE)).toBeNull();
    expect(screen.getAllByText(FEATURED_TITLE)).toHaveLength(1);
    // None of the four featured posts is previewed again.
    for (const id of [70, 69, 68, 67]) {
      expect(screen.queryByTestId(`news-preview-${id}`)).toBeNull();
    }
  });

  it('shows at most five previews', async () => {
    feed = [70, 69, 68, 67, 66, 65, 64, 63, 62, 61, 60].map(id =>
      makeWordPressPost(id, { title: `Headline ${id}` }),
    );
    await launchApp();
    await screen.findByTestId('news-preview-66');
    expect(previewIds()).toEqual(['66', '65', '64', '63', '62']);
  });

  it('uses the placeholder for a post without an image', async () => {
    await launchApp();
    await ready();
    expect(
      within(screen.getByTestId('news-preview-50')).getByTestId(
        'news-preview-image-placeholder',
      ),
    ).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('news-preview-60')).getByTestId(
        'news-preview-image',
      ),
    ).toBeOnTheScreen();
  });

  it('has no Latest News heading or See All when the feed only has the featured post', async () => {
    feed = [makeWordPressPost(70, { title: FEATURED_TITLE })];
    await launchApp();
    await screen.findByText(FEATURED_TITLE);
    expect(screen.queryByText(en['home.sections.latestNews'])).toBeNull();
    expect(screen.queryByTestId('latest-news-see-all')).toBeNull();
  });

  it('adds no loading or error text of its own while the feed fails (the Featured slot carries it)', async () => {
    mode = 'offline';
    await launchApp();
    await screen.findByText(en['news.feed.retry']);
    expect(screen.queryByText(en['home.sections.latestNews'])).toBeNull();
    expect(screen.getAllByText(en['news.feed.retry'])).toHaveLength(1);
  });
});

describe('navigation', () => {
  it('opens Article Detail with the real post ID, and Back goes to the News list', async () => {
    const { user, navigationRef } = await launchApp();
    await user.press(await ready());
    expect(await screen.findByText('Full body 60')).toBeOnTheScreen();
    expect(navigationRef.getCurrentRoute()).toMatchObject({
      name: 'ArticleDetail',
      params: { articleId: 60 },
    });
    expect(
      screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
    ).toHaveLength(4);
    await act(async () => {
      navigationRef.goBack();
    });
    expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
  });

  it('See All opens the existing News list', async () => {
    const { user, navigationRef } = await launchApp();
    await ready();
    await user.press(screen.getByTestId('latest-news-see-all'));
    expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
    expect(
      await screen.findAllByRole('button', { name: /^Second preview/ }),
    ).not.toHaveLength(0);
  });

  it('shares the one feed request with Featured News and the News tab', async () => {
    const { user } = await launchApp();
    await ready();
    const feedRequests = () =>
      fetchMock.mock.calls.filter(call =>
        /\/posts$/.test(new URL((call[0] as Request).url).pathname),
      );
    expect(feedRequests()).toHaveLength(1);
    await user.press(screen.getByTestId('latest-news-see-all'));
    await screen.findAllByText('Third preview');
    expect(feedRequests()).toHaveLength(1);
  });
});

describe('language and theme', () => {
  it('keeps the WordPress text as published and localizes only the interface', async () => {
    const { user } = await launchApp();
    await ready();
    expect(screen.getByText(en['home.latestNews.seeAll'])).toBeOnTheScreen();
    await chooseNepali(user);
    const first = within(screen.getByTestId('news-preview-60'));
    expect(first.getByText(NEPALI_TITLE)).toBeOnTheScreen();
    expect(first.getByTestId('news-preview-author')).toHaveTextContent(
      'लेखक: सुनिता साह',
    );
    expect(first.getByText(/२०२६/)).toBeOnTheScreen();
    expect(screen.getByText(np['home.sections.latestNews'])).toBeOnTheScreen();
    expect(screen.getByText(np['home.latestNews.seeAll'])).toBeOnTheScreen();
    expect(within(latest()).getByText('Second preview')).toBeOnTheScreen();
  });

  it('uses theme tokens in light and dark', async () => {
    const { user } = await launchApp();
    const row = await ready();
    const title = () =>
      StyleSheet.flatten(
        within(screen.getByTestId('news-preview-60')).getByText(NEPALI_TITLE)
          .props.style,
      ).color;
    const seeAll = () =>
      StyleSheet.flatten(
        screen.getByText(en['home.latestNews.seeAll']).props.style,
      ).color;
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({
      backgroundColor: appColors.light.surface,
      borderColor: appColors.light.border,
    });
    expect(title()).toBe(appColors.light.text);
    expect(seeAll()).toBe(appColors.light.primary);

    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(
      StyleSheet.flatten(screen.getByTestId('news-preview-60').props.style),
    ).toMatchObject({
      backgroundColor: appColors.dark.surface,
      borderColor: appColors.dark.border,
    });
    expect(title()).toBe(appColors.dark.text);
  });
});

describe('thumbnail', () => {
  it('fills the full height of the row at a fixed width the text cannot squeeze', async () => {
    await launchApp();
    await ready();
    const image = within(screen.getByTestId('news-preview-60')).getByTestId(
      'news-preview-image',
    );
    expect(StyleSheet.flatten(image.props.style)).toMatchObject({
      width: 96,
      alignSelf: 'stretch',
      flexShrink: 0,
    });
    expect(StyleSheet.flatten(image.props.style).aspectRatio).toBeUndefined();
  });
});
