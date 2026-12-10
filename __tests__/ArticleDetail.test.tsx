/**
 * Article Detail (Issue #90): the full WordPress article for the tapped post,
 * on the real app with a FAKE WordPress API serving test fixtures (no real
 * network, no device). The article text is Nepali on purpose: it must stay as
 * published whatever the app language is.
 */
import { CommonActions } from '@react-navigation/native';
import { Linking, StyleSheet } from 'react-native';
import { act, screen, within } from '@testing-library/react-native';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import {
  installFakeWordPress,
  makeWordPressArticle,
  makeWordPressPost,
  type FakeWordPressReply,
  type FakeWordPressRequest,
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

const POST_ID = 4321;
const TITLE = 'मधेश सरकारको नयाँ नीति';
const CONTENT = `
<!-- wp:paragraph -->
<p>मधेश प्रदेश सरकारले आज <strong>नयाँ नीति</strong> सार्वजनिक गर्‍यो। <a href="https://madheshi.com/other/">थप पढ्नुहोस्</a></p>
<!-- /wp:paragraph -->
<!-- wp:heading -->
<h2 class="wp-block-heading">मुख्य बुँदा</h2>
<!-- /wp:heading -->
<!-- wp:list -->
<ul><li>पहिलो बुँदा</li><li>दोस्रो बुँदा</li></ul>
<!-- /wp:list -->
<!-- wp:image -->
<figure class="wp-block-image"><img src="https://example.test/inline.jpg" alt="बैठक" width="800" height="400"/><figcaption>बैठकको फोटो</figcaption></figure>
<!-- /wp:image -->
<p>अन्तिम अनुच्छेद</p>
`;

const feed = [
  makeWordPressPost(POST_ID, { title: TITLE }),
  makeWordPressPost(502, { title: 'अर्को समाचार' }),
];

type Reply = FakeWordPressReply | Promise<FakeWordPressReply>;

/** Serves the feed, and `article(id)` for `posts/{id}`. */
function serve(article: (id: number) => Reply) {
  return installFakeWordPress((request: FakeWordPressRequest) =>
    request.postId === null
      ? { body: feed, totalPages: 1 }
      : (article(request.postId) as FakeWordPressReply),
  );
}

const fullArticle = (id: number) => ({
  body: makeWordPressArticle(id, {
    title: TITLE,
    contentHtml: CONTENT,
    author: 'रवि यादव',
    imageUrl: 'https://example.test/hero-large.jpg',
    imageAlt: 'मुख्य तस्बिर',
    categories: ['राजनीति'],
  }),
});

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

async function openArticle(titleOnCard = TITLE) {
  const app = await launchApp();
  await app.user.press(bottomTab('News'));
  await app.user.press(
    await screen.findByRole('button', { name: new RegExp(`^${titleOnCard}`) }),
  );
  return app;
}

const articleRequests = (fetchMock: jest.SpyInstance) =>
  fetchMock.mock.calls
    .map(call => new URL((call[0] as Request).url))
    .filter(url => /\/posts\/\d+$/.test(url.pathname));

describe('fetching the article', () => {
  it('requests posts/{id} for the tapped card, not for another post', async () => {
    const fetchMock = serve(fullArticle);
    await openArticle();

    expect(
      await screen.findByText('रवि यादव', { exact: false }),
    ).toBeOnTheScreen();
    const requests = articleRequests(fetchMock);
    expect(requests).toHaveLength(1);
    expect(requests[0].pathname.endsWith(`/posts/${POST_ID}`)).toBe(true);
  });

  it('requests the other post when the other card is tapped', async () => {
    const fetchMock = serve(fullArticle);
    await openArticle('अर्को समाचार');
    await screen.findByText(TITLE);

    expect(articleRequests(fetchMock)[0].pathname.endsWith('/posts/502')).toBe(
      true,
    );
  });
});

describe('rendering the full article', () => {
  it('shows title, author, date, category, featured image and the complete content', async () => {
    serve(fullArticle);
    await openArticle();

    expect(await screen.findByText(TITLE)).toBeOnTheScreen();
    expect(screen.getByText('By रवि यादव')).toBeOnTheScreen();
    expect(screen.getByText('Nov 20, 2026')).toBeOnTheScreen();
    expect(screen.getByText('राजनीति')).toBeOnTheScreen();

    const hero = screen.getByTestId('article-hero-image');
    expect((hero.props.source as { uri: string }).uri).toBe(
      'https://example.test/hero-large.jpg',
    );

    // The complete body, as published.
    expect(screen.getByText('नयाँ नीति')).toBeOnTheScreen();
    expect(screen.getByText('मुख्य बुँदा')).toBeOnTheScreen();
    expect(screen.getByText('पहिलो बुँदा')).toBeOnTheScreen();
    expect(screen.getByText('दोस्रो बुँदा')).toBeOnTheScreen();
    expect(screen.getByText('बैठकको फोटो')).toBeOnTheScreen();
    expect(screen.getByText('अन्तिम अनुच्छेद')).toBeOnTheScreen();
    expect(screen.getAllByText('•')).toHaveLength(2);
    expect(
      (
        screen.getByTestId('article-content-image').props.source as {
          uri: string;
        }
      ).uri,
    ).toBe('https://example.test/inline.jpg');
    // The old placeholder is gone.
    expect(screen.queryByText(/later update/)).toBeNull();
  });

  it('marks the title and headings as headers and links as links', async () => {
    serve(fullArticle);
    await openArticle();
    await screen.findByText(TITLE);

    expect(screen.getAllByRole('header').map(h => h.props.children)).toEqual(
      expect.arrayContaining([TITLE]),
    );
    expect(
      screen.getByRole('header', { name: 'मुख्य बुँदा' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'थप पढ्नुहोस्' }),
    ).toBeOnTheScreen();
  });

  it('opens a link in the article with the system handler', async () => {
    serve(fullArticle);
    const open = jest
      .spyOn(Linking, 'openURL')
      .mockImplementation(() => Promise.resolve());
    const { user } = await openArticle();
    await screen.findByText(TITLE);

    await user.press(screen.getByRole('link', { name: 'थप पढ्नुहोस्' }));
    expect(open).toHaveBeenCalledWith('https://madheshi.com/other/');
  });

  it('leaves out a content image that fails to load, but keeps the text', async () => {
    serve(fullArticle);
    await openArticle();
    await screen.findByText(TITLE);

    await act(async () => {
      screen.getByTestId('article-content-image').props.onError();
    });
    expect(screen.queryByTestId('article-content-image')).toBeNull();
    expect(screen.getByText('अन्तिम अनुच्छेद')).toBeOnTheScreen();
  });

  it('copes with a missing author, image, categories and date', async () => {
    serve(id => ({
      body: makeWordPressArticle(id, {
        title: TITLE,
        contentHtml: '<p>केवल पाठ</p>',
        author: null,
        imageUrl: null,
        categories: [],
        date: '',
      }),
    }));
    await openArticle();

    expect(await screen.findByText('केवल पाठ')).toBeOnTheScreen();
    expect(screen.queryByText(/^By /)).toBeNull();
    expect(screen.queryByTestId('article-hero-image')).toBeNull();
    expect(screen.queryByText('Nov 20, 2026')).toBeNull();
  });

  it('says so when the article has no text, or is password protected', async () => {
    serve(id => ({
      body: makeWordPressArticle(id, { title: TITLE, contentHtml: '' }),
    }));
    await openArticle();
    expect(
      await screen.findByText(en['news.article.noContent']),
    ).toBeOnTheScreen();
    expect(screen.getByText(TITLE)).toBeOnTheScreen();
  });

  it('shows the protected message for a password-protected post', async () => {
    serve(id => ({
      body: makeWordPressArticle(id, {
        title: TITLE,
        contentHtml: '<p>secret</p>',
        isProtected: true,
      }),
    }));
    await openArticle();
    expect(
      await screen.findByText(en['news.article.protected']),
    ).toBeOnTheScreen();
    expect(screen.queryByText('secret')).toBeNull();
  });
});

describe('loading, error and retry', () => {
  it('shows a loading state until the article arrives', async () => {
    let release: (reply: FakeWordPressReply) => void = () => {};
    const pending = new Promise<FakeWordPressReply>(resolve => {
      release = resolve;
    });
    serve(() => pending);
    await openArticle();

    expect(
      await screen.findByText(en['news.article.loading']),
    ).toBeOnTheScreen();
    await act(async () => {
      release(fullArticle(POST_ID));
    });
    expect(await screen.findByText('अन्तिम अनुच्छेद')).toBeOnTheScreen();
    expect(screen.queryByText(en['news.article.loading'])).toBeNull();
  });

  it('shows a network error with a working retry, never the raw error', async () => {
    let online = false;
    const fetchMock = serve(id => (online ? fullArticle(id) : 'network-error'));
    const { user } = await openArticle();

    expect(
      await screen.findByText(en['news.article.error.title']),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(en['news.article.error.network']),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Network request failed/)).toBeNull();

    online = true;
    await user.press(
      screen.getByRole('button', { name: en['news.feed.retry'] }),
    );
    expect(await screen.findByText('अन्तिम अनुच्छेद')).toBeOnTheScreen();
    expect(articleRequests(fetchMock)).toHaveLength(2);
    expect(screen.queryByText(en['news.article.error.title'])).toBeNull();
  });

  it('shows a server error message for an HTTP failure', async () => {
    serve(() => ({ status: 500, body: { code: 'oops' } }));
    await openArticle();
    expect(
      await screen.findByText(en['news.article.error.server']),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/500/)).toBeNull();
  });

  it('shows "not available" without a retry button when the post does not exist', async () => {
    serve(() => ({ status: 404, body: { code: 'rest_post_invalid_id' } }));
    await openArticle();

    expect(
      await screen.findByText(en['news.article.notFound.title']),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(en['news.article.notFound.description']),
    ).toBeOnTheScreen();
    expect(
      screen.queryByRole('button', { name: en['news.feed.retry'] }),
    ).toBeNull();
  });

  it('does not request anything for an invalid article ID', async () => {
    const fetchMock = serve(fullArticle);
    const { navigationRef } = await launchApp();
    await act(async () => {
      navigationRef.dispatch(
        CommonActions.navigate('News', {
          screen: 'ArticleDetail',
          params: { articleId: 0 },
        }),
      );
    });

    expect(
      await screen.findByText(en['news.article.notFound.title']),
    ).toBeOnTheScreen();
    expect(articleRequests(fetchMock)).toHaveLength(0);
  });
});

describe('language and theme', () => {
  it('translates the labels but not the article', async () => {
    serve(fullArticle);
    const { user } = await openArticle();
    await screen.findByText(TITLE);
    await user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(await screen.findByText('लेखक: रवि यादव')).toBeOnTheScreen();
    expect(screen.getByText(/[०-९]/)).toBeOnTheScreen(); // the date, in Devanagari digits
    // Title and body are untouched.
    expect(screen.getByText(TITLE)).toBeOnTheScreen();
    expect(screen.getByText('अन्तिम अनुच्छेद')).toBeOnTheScreen();
  });

  it('shows the error labels in Nepali', async () => {
    serve(() => 'network-error');
    const { user } = await openArticle();
    await screen.findByText(en['news.article.error.title']);
    await user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(
      await screen.findByText(np['news.article.error.title']),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(np['news.article.error.network']),
    ).toBeOnTheScreen();
  });

  it('uses the dark theme colours for the title and the body', async () => {
    serve(fullArticle);
    const { user } = await openArticle();
    const colorOf = (text: string) =>
      StyleSheet.flatten(screen.getByText(text).props.style).color;
    await screen.findByText(TITLE);
    expect(colorOf(TITLE)).toBe(appColors.light.text);

    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(colorOf(TITLE)).toBe(appColors.dark.text);
    // Body text is a span inside the paragraph, which carries the colour.
    const paragraph = screen.getByText('अन्तिम अनुच्छेद').parent;
    expect(StyleSheet.flatten(paragraph?.props.style).color).toBe(
      appColors.dark.text,
    );
  });
});

describe('metadata row: Date · Source · Author', () => {
  const SOURCE_NAME = 'दावानल संवाददाता';
  const SOURCE_URL = 'https://dawanal.com/2026/12/08/21140/';
  const withSource = (acf: unknown) => (id: number) => ({
    body: makeWordPressArticle(id, {
      title: TITLE,
      contentHtml: '<p>केवल पाठ</p>',
      author: 'रवि यादव',
      acf,
    }),
  });
  /** The parts of the row, in the order they appear on screen. */
  const parts = () =>
    within(screen.getByTestId('article-meta'))
      .getAllByTestId(/^article-meta-(date|source|author)$/)
      .map(node => (node.props.testID as string).replace('article-meta-', ''));

  it('shows date, source and author in that order on one horizontal row, spread across the width', async () => {
    serve(withSource({ source_name: SOURCE_NAME, source_url: SOURCE_URL }));
    await openArticle();
    await screen.findByText(TITLE);

    expect(parts()).toEqual(['date', 'source', 'author']);
    expect(screen.getByText('Nov 20, 2026')).toBeOnTheScreen();
    expect(screen.getByText(SOURCE_NAME)).toBeOnTheScreen();
    expect(screen.getByText('By रवि यादव')).toBeOnTheScreen();
    expect(
      StyleSheet.flatten(screen.getByTestId('article-meta').props.style),
    ).toMatchObject({
      flexDirection: 'row',
      justifyContent: 'space-between',
    });
  });

  it('makes the source a link that opens the original article', async () => {
    serve(withSource({ source_name: SOURCE_NAME, source_url: SOURCE_URL }));
    const open = jest
      .spyOn(Linking, 'openURL')
      .mockImplementation(() => Promise.resolve());
    const { user } = await openArticle();
    await screen.findByText(TITLE);

    const link = screen.getByRole('link', { name: SOURCE_NAME });
    expect(link.props.accessibilityHint).toBe(en['news.article.sourceHint']);
    open.mockClear(); // calls made by earlier tests on the shared mock
    await user.press(link);
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(SOURCE_URL);
  });

  it('does not crash or show anything when the system cannot open the link', async () => {
    serve(withSource({ source_name: SOURCE_NAME, source_url: SOURCE_URL }));
    jest
      .spyOn(Linking, 'openURL')
      .mockImplementation(() => Promise.reject(new Error('no handler')));
    const { user } = await openArticle();
    await screen.findByText(TITLE);

    await user.press(screen.getByRole('link', { name: SOURCE_NAME }));
    expect(screen.getByTestId('article-meta')).toBeOnTheScreen();
  });

  it('shows the name as plain text when the address is missing or invalid', async () => {
    for (const source_url of [undefined, '', 'not a url']) {
      serve(withSource({ source_name: SOURCE_NAME, source_url }));
      await openArticle();
      await screen.findByText(TITLE);

      expect(parts()).toEqual(['date', 'source', 'author']);
      expect(screen.queryByRole('link', { name: SOURCE_NAME })).toBeNull();
      await act(async () => {
        screen.unmount();
      });
    }
  });

  it('leaves the source out, with no placeholder, when the name is empty or missing', async () => {
    for (const acf of [
      undefined,
      false,
      [],
      { source_name: '', source_url: SOURCE_URL },
      { source_name: '   ', source_url: SOURCE_URL },
    ]) {
      serve(withSource(acf));
      await openArticle();
      await screen.findByText(TITLE);

      expect(parts()).toEqual(['date', 'author']);
      expect(screen.queryByTestId('article-meta-source')).toBeNull();
      await act(async () => {
        screen.unmount();
      });
    }
  });

  it('shows just the source when the date and author are missing, and nothing when all are', async () => {
    serve(id => ({
      body: makeWordPressArticle(id, {
        title: TITLE,
        author: null,
        date: '',
        acf: { source_name: SOURCE_NAME, source_url: SOURCE_URL },
      }),
    }));
    await openArticle();
    await screen.findByText(TITLE);
    expect(parts()).toEqual(['source']);
    await act(async () => {
      screen.unmount();
    });

    serve(id => ({
      body: makeWordPressArticle(id, { title: TITLE, author: null, date: '' }),
    }));
    await openArticle();
    await screen.findByText(TITLE);
    expect(screen.queryByTestId('article-meta')).toBeNull();
  });

  it('keeps the source as published in Nepali, while the author label follows the language', async () => {
    serve(withSource({ source_name: SOURCE_NAME, source_url: SOURCE_URL }));
    const { user } = await openArticle();
    await screen.findByText(TITLE);
    await user.press(
      screen.getAllByRole('button', { name: /Change language/ })[0],
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(parts()).toEqual(['date', 'source', 'author']);
    expect(screen.getByText(SOURCE_NAME)).toBeOnTheScreen();
    expect(screen.getByText('लेखक: रवि यादव')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: SOURCE_NAME }).props.accessibilityHint,
    ).toBe(np['news.article.sourceHint']);
  });
});
