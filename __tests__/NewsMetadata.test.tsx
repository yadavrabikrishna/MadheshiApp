/**
 * The article metadata row (Date · Source · Author) on the News list and on
 * Home (featured card and latest previews), the same row as on Article Detail.
 * Real app, FAKE WordPress API, Node SQLite database. The source and author are
 * only ever the post's own `acf.source_name` / `acf.source_url` and embedded
 * author, and they survive in the offline feed cache.
 */
import { act, screen, within } from '@testing-library/react-native';
import { Linking, StyleSheet } from 'react-native';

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

const SOURCE_NAME = 'दावानल संवाददाता';
const SOURCE_URL = 'https://dawanal.com/2026/12/08/21140/';

let mode: 'online' | 'offline';

// 70 featured (all three parts, linked source) · 60 name only (plain text) ·
// 50 no source at all · 40 blank name with an address (hidden).
const feed = () => [
  makeWordPressPost(70, {
    title: 'Featured story',
    author: 'रवि यादव',
    acf: { source_name: SOURCE_NAME, source_url: SOURCE_URL },
  }),
  makeWordPressPost(60, {
    title: 'Plain source story',
    author: 'Desk',
    acf: { source_name: 'Local Desk', source_url: 'not a url' },
  }),
  makeWordPressPost(50, { title: 'No source story', author: 'Desk' }),
  makeWordPressPost(40, {
    title: 'Blank name story',
    acf: { source_name: ' ', source_url: SOURCE_URL },
  }),
];

beforeEach(() => {
  mode = 'online';
  installFakeWordPress(({ postId }): FakeWordPressReply => {
    if (mode === 'offline') {
      return 'network-error';
    }
    return postId === null
      ? { body: feed(), totalPages: 1 }
      : { body: makeWordPressArticle(postId, { title: `Article ${postId}` }) };
  });
  jest.mocked(Linking.openURL).mockReset().mockResolvedValue(undefined);
});

afterEach(() => jest.restoreAllMocks());

const partsOf = (row: ReturnType<typeof screen.getByTestId>) =>
  within(row)
    .getAllByTestId(/-(date|source|author)$/)
    .map(node => (node.props.testID as string).split('-').pop());

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

async function openNewsList(app: App) {
  await app.user.press(bottomTab('News'));
  await screen.findByTestId('news-card-meta-70');
}

describe('News list', () => {
  it('shows Date · Source · Author on one spread-out row of every card, and only what exists', async () => {
    const app = await launchApp();
    await openNewsList(app);

    const row70 = screen.getByTestId('news-card-meta-70');
    expect(partsOf(row70)).toEqual(['date', 'source', 'author']);
    expect(StyleSheet.flatten(row70.props.style)).toMatchObject({
      flexDirection: 'row',
      justifyContent: 'space-between',
    });
    expect(partsOf(screen.getByTestId('news-card-meta-60'))).toEqual([
      'date',
      'source',
      'author',
    ]);
    expect(partsOf(screen.getByTestId('news-card-meta-50'))).toEqual([
      'date',
      'author',
    ]);
    expect(partsOf(screen.getByTestId('news-card-meta-40'))).toEqual(['date']);
    expect(screen.getByText('By रवि यादव')).toBeOnTheScreen();
  });

  it('links the source only when the address is valid', async () => {
    const app = await launchApp();
    await openNewsList(app);

    expect(
      within(screen.getByTestId('news-card-meta-70')).getByRole('link', {
        name: SOURCE_NAME,
      }),
    ).toBeOnTheScreen();
    // Name with an invalid address: plain text.
    expect(
      within(screen.getByTestId('news-card-meta-60')).getByText('Local Desk'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Local Desk' })).toBeNull();
  });

  it('pressing the source opens the original article, not the Madheshi article', async () => {
    const app = await launchApp();
    await openNewsList(app);

    jest.mocked(Linking.openURL).mockClear();
    await app.user.press(
      within(screen.getByTestId('news-card-meta-70')).getByRole('link', {
        name: SOURCE_NAME,
      }),
    );
    expect(Linking.openURL).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).toHaveBeenCalledWith(SOURCE_URL);
    expect(app.navigationRef.getCurrentRoute()?.name).toBe('NewsList');
  });

  it('pressing the card still opens the article', async () => {
    const app = await launchApp();
    await openNewsList(app);
    await app.user.press(
      screen.getByRole('button', { name: /^No source story/ }),
    );
    expect(app.navigationRef.getCurrentRoute()?.name).toBe('ArticleDetail');
  });

  it('keeps the source and author in the offline feed cache', async () => {
    const first = await launchApp();
    await openNewsList(first);
    await act(async () => {
      screen.unmount();
    });
    mode = 'offline';
    const app = await launchApp({ database: first.database });
    await openNewsList(app);

    expect(partsOf(screen.getByTestId('news-card-meta-70'))).toEqual([
      'date',
      'source',
      'author',
    ]);
    expect(screen.getByText(SOURCE_NAME)).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('news-card-meta-70')).getByRole('link', {
        name: SOURCE_NAME,
      }),
    ).toBeOnTheScreen();
  });

  it('shows the author label in Nepali and the source as published', async () => {
    const app = await launchApp();
    await openNewsList(app);
    await app.user.press(
      screen.getAllByRole('button', { name: en['header.changeLanguage'] })[0],
    );
    await app.user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(
      screen.getByText(
        np['news.article.byAuthor'].replace('{author}', 'रवि यादव'),
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText(SOURCE_NAME)).toBeOnTheScreen();
  });
});

describe('Home', () => {
  it('shows Date · Source (author moves above the title) on the featured cards', async () => {
    await launchApp();
    const featured = await screen.findByTestId('news-card-meta-70');
    expect(partsOf(featured)).toEqual(['date', 'source']);
    expect(screen.getAllByTestId('news-card-author')[0]).toHaveTextContent(
      'By रवि यादव',
    );
    expect(
      within(featured).getByRole('link', { name: SOURCE_NAME }),
    ).toBeOnTheScreen();

    // The four posts are all featured cards now (Latest News starts after them).
    const slot = screen.getByTestId('home-section-featuredNews');
    expect(partsOf(within(slot).getByTestId('news-card-meta-60'))).toEqual([
      'date',
      'source',
    ]);
    expect(partsOf(within(slot).getByTestId('news-card-meta-50'))).toEqual([
      'date',
    ]);
    expect(partsOf(within(slot).getByTestId('news-card-meta-40'))).toEqual([
      'date',
    ]);
    // 70, 60 and 50 have an author line; 40 has none.
    expect(within(slot).getAllByTestId('news-card-author')).toHaveLength(3);
    expect(StyleSheet.flatten(featured.props.style)).toMatchObject({
      flexDirection: 'row',
      justifyContent: 'space-between',
    });
  });

  it('opens the original source from the featured card without opening the article', async () => {
    const app = await launchApp();
    const featured = await screen.findByTestId('news-card-meta-70');
    jest.mocked(Linking.openURL).mockClear();
    await app.user.press(
      within(featured).getByRole('link', { name: SOURCE_NAME }),
    );
    expect(Linking.openURL).toHaveBeenCalledWith(SOURCE_URL);
    expect(app.navigationRef.getCurrentRoute()?.name).not.toBe('ArticleDetail');
  });

  it('keeps the source on Home when the app starts offline', async () => {
    const first = await launchApp();
    await screen.findByTestId('news-card-meta-70');
    await act(async () => {
      screen.unmount();
    });
    mode = 'offline';
    await launchApp({ database: first.database });

    const featured = await screen.findByTestId('news-card-meta-70');
    expect(partsOf(featured)).toEqual(['date', 'source']);
    expect(screen.getAllByTestId('news-card-author')[0]).toBeOnTheScreen();
    expect(screen.getByText(SOURCE_NAME)).toBeOnTheScreen();
  });
});
