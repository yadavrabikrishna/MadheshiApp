/**
 * Website article links opening the real app UI on a Node SQLite database, with
 * a fake WordPress API. `Linking` is simulated: this is not a device test.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { DatabaseSync } from 'node:sqlite';
import { useState } from 'react';
import { Alert, BackHandler, Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppBootstrap, AppRoot } from '../src/app';
import { useIncomingArticleLink } from '../src/features/articleLinks';
import { mapWordPressArticle } from '../src/features/news/article';
import { mapWordPressPost } from '../src/features/news/wordpress';
import { en } from '../src/i18n/resources/en';
import { createBookmarksRepository } from '../src/storage/bookmarksRepository';
import { createHistoryRepository } from '../src/storage/historyRepository';
import { runMigrations } from '../src/storage/migrations';
import { createNewsCacheRepository } from '../src/storage/newsCacheRepository';
import { createPreferencesRepository } from '../src/storage/preferencesRepository';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../src/test-utils/createTestDatabase';
import {
  installFakeWordPress,
  makeWordPressArticle,
  makeWordPressPost,
  type FakeWordPressReply,
} from '../src/test-utils/fakeWordPress';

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

const url = (slug: string) => `https://madheshi.com/${slug}/`;
const IDS: Record<string, number> = { first: 11, second: 22 };

let emit: (link: string) => Promise<void>;
let initialUrl: string | null;

beforeEach(() => {
  initialUrl = null;
  // The preset's Linking mock keeps its calls between tests.
  jest.spyOn(Linking, 'openURL').mockClear();
  jest
    .spyOn(Linking, 'getInitialURL')
    .mockImplementation(async () => initialUrl);
  const handlers: ((event: { url: string }) => void)[] = [];
  jest
    .spyOn(Linking, 'addEventListener')
    .mockImplementation((_type, handler) => {
      handlers.push(handler);
      return { remove: jest.fn() } as never;
    });
  emit = async link => {
    await act(async () => {
      handlers.forEach(handler => handler({ url: link }));
    });
  };
});

afterEach(() => jest.restoreAllMocks());

interface Options {
  offline?: boolean;
  /** What `posts?slug=` returns instead of the matching fixture. */
  posts?: { id: number; slug: string }[];
  /** Slugs that are WordPress pages. */
  pages?: string[];
  /** Status for both slug lookups. */
  lookupStatus?: number;
  /** Status for `posts/{id}`. */
  articleStatus?: number;
  /** Replaces the whole answer of `posts/{id}`. */
  articleReply?: FakeWordPressReply;
  /** Replaces the whole answer of both slug lookups. */
  lookupReply?: FakeWordPressReply;
  /** Child pages: slugs that exist only under a parent page. */
  childPages?: string[];
  /** Fail the News feed, so what was stored before stays stored. */
  feedFails?: boolean;
  /** A slug whose lookup waits for this promise. */
  hold?: { slug: string; until: Promise<void> };
  /** A slug whose lookup answers 500. */
  failSlug?: string;
}

function serve(options: Options = {}) {
  return installFakeWordPress(async ({ url: request, postId }) => {
    if (options.offline) {
      return 'network-error';
    }
    if (postId !== null) {
      if (options.articleReply) {
        return options.articleReply;
      }
      if (options.articleStatus) {
        return { status: options.articleStatus, body: {} };
      }
      const slug = Object.keys(IDS).find(key => IDS[key] === postId);
      return {
        body: { ...makeWordPressArticle(postId), link: url(slug ?? 'x') },
      };
    }
    const slug = request.searchParams.get('slug');
    if (slug === null) {
      return options.feedFails ? { status: 500 } : { body: [], totalPages: 1 };
    }
    if (options.hold?.slug === slug) {
      await options.hold.until;
    }
    if (options.failSlug === slug) {
      return { status: 500, body: {} };
    }
    if (options.lookupReply) {
      return options.lookupReply;
    }
    if (options.lookupStatus) {
      return { status: options.lookupStatus, body: {} };
    }
    if (request.pathname.endsWith('/pages')) {
      if (options.childPages?.includes(slug)) {
        return { body: [{ id: 901, slug, parent: 5 }] };
      }
      return {
        body: options.pages?.includes(slug)
          ? [{ id: 900, slug, parent: 0 }]
          : [],
      };
    }
    return {
      body: options.posts ?? (IDS[slug] ? [{ id: IDS[slug], slug }] : []),
    };
  });
}

const lookups = (fetchMock: jest.SpyInstance) =>
  fetchMock.mock.calls.filter(call =>
    (call[0] as Request).url.includes('slug='),
  );

function Harness({
  file,
  ready,
}: {
  file: DatabaseSync;
  ready: Promise<void>;
}) {
  const [link, clear] = useIncomingArticleLink();
  // AppBootstrap reopens storage when these change, and this component re-renders
  // for every link, so they are created once (the app uses module functions).
  const [storage] = useState(() => {
    const open = async () => {
      await ready;
      const db = createTestDatabase(file);
      await runMigrations(db);
      return db;
    };
    return {
      initializeStorage: async () => createPreferencesRepository(await open()),
      initializeBookmarks: async () => createBookmarksRepository(await open()),
      initializeNewsCache: async () => createNewsCacheRepository(await open()),
      initializeHistory: async () => createHistoryRepository(await open()),
    };
  });
  return (
    <SafeAreaProvider>
      <AppBootstrap {...storage}>
        <AppRoot articleLink={link} onArticleLinkHandled={clear} />
      </AppBootstrap>
    </SafeAreaProvider>
  );
}

async function launch(
  file = createRawTestDatabase(),
  ready: Promise<void> = Promise.resolve(),
) {
  return render(<Harness file={file} ready={ready} />);
}

const text = (id: number) => screen.findByText(`Full text of article ${id}.`);

it('opens the article on a cold start', async () => {
  serve();
  initialUrl = url('first');
  await launch();
  expect(await text(11)).toBeOnTheScreen();
});

it('opens a link while the app is running', async () => {
  serve();
  await launch();
  await screen.findByRole('button', { name: /, tab, 1 of 4/ });
  await emit(url('first'));
  expect(await text(11)).toBeOnTheScreen();
  await emit(url('second'));
  expect(await text(22)).toBeOnTheScreen();
});

it('keeps a link that arrives before startup has finished', async () => {
  serve();
  let finish = () => {};
  await launch(
    createRawTestDatabase(),
    new Promise<void>(resolve => {
      finish = resolve;
    }),
  );
  await emit(url('first'));
  await act(async () => finish());
  expect(await text(11)).toBeOnTheScreen();
});

const pause = () =>
  act(async () => new Promise(resolve => setTimeout(resolve, 100)));

const spies = () => ({
  browser: jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never),
  alert: jest.spyOn(Alert, 'alert').mockImplementation(() => {}),
});

const tabs = () => screen.findByRole('button', { name: /, tab, 1 of 4/ });
const notFound = () => screen.findByText(en['news.article.notFound.title']);

/** Reads an article online, then closes the app, leaving it in the cache. */
async function readThenClose() {
  const file = createRawTestDatabase();
  serve();
  initialUrl = url('first');
  const app = await launch(file);
  await text(11);
  await pause();
  await app.unmount();
  jest.mocked(globalThis.fetch).mockRestore();
  return file;
}

it('asks for both a post and a page, once', async () => {
  const fetchMock = serve();
  initialUrl = url('first');
  await launch();
  await text(11);
  const paths = lookups(fetchMock).map(
    call => new URL((call[0] as Request).url).pathname,
  );
  expect(paths).toEqual(['/wp-json/wp/v2/posts', '/wp-json/wp/v2/pages']);
});

it('sends a known page to the browser without a request', async () => {
  const fetchMock = serve();
  const { browser } = spies();
  initialUrl = 'https://madheshi.com/privacy-policy/?ref=1';
  await launch();
  await tabs();
  await pause();
  expect(browser).toHaveBeenCalledTimes(1);
  expect(browser).toHaveBeenCalledWith(initialUrl);
  expect(lookups(fetchMock)).toHaveLength(0);
});

it.each([
  'https://madheshi.com/nepal/madhesh/',
  'https://madheshi.com/tag/bara/',
  'https://madheshi.com/sitemap.xml',
  'https://madheshi.com/society/',
  'https://madheshi.com/religion-and-culture/',
])('hands %s back without a request', async address => {
  const fetchMock = serve();
  const { browser } = spies();
  initialUrl = address;
  await launch();
  await tabs();
  await pause();
  expect(browser).toHaveBeenCalledWith(address);
  expect(lookups(fetchMock)).toHaveLength(0);
});

it('ignores another host', async () => {
  const fetchMock = serve();
  const { browser } = spies();
  initialUrl = 'https://example.test/story/';
  await launch();
  await tabs();
  await pause();
  expect(browser).not.toHaveBeenCalled();
  expect(lookups(fetchMock)).toHaveLength(0);
});

it.each<[string, Options]>([
  ['is a new WordPress page', { posts: [], pages: ['campaign'] }],
  ['is neither post nor page', {}],
  [
    'is both a post and a page',
    { posts: [{ id: 11, slug: 'campaign' }], pages: ['campaign'] },
  ],
  [
    'matches two posts',
    {
      posts: [
        { id: 11, slug: 'campaign' },
        { id: 22, slug: 'campaign' },
      ],
    },
  ],
  ['only has a similar post', { posts: [{ id: 22, slug: 'campaign-2' }] }],
])('returns a URL to the browser when it %s', async (_name, options) => {
  serve(options);
  const { browser } = spies();
  initialUrl = url('campaign');
  await launch();
  await tabs();
  await pause();
  expect(browser).toHaveBeenCalledWith(url('campaign'));
  expect(screen.queryByText(/Full text of article/)).toBeNull();
});

it('shows "not available" for a removed article, despite the cache', async () => {
  const file = await readThenClose();
  serve({ posts: [], articleStatus: 404 });
  const { browser } = spies();
  await launch(file);
  expect(await notFound()).toBeOnTheScreen();
  expect(screen.queryByText('Full text of article 11.')).toBeNull();
  expect(browser).not.toHaveBeenCalled();
});

it('shows "not available" when the article itself returns 404', async () => {
  serve({ articleStatus: 404 });
  initialUrl = url('first');
  await launch();
  expect(await notFound()).toBeOnTheScreen();
});

it.each<[string, Options, string]>([
  ['offline', { offline: true }, en['news.article.error.network']],
  ['server error', { lookupStatus: 500 }, en['news.article.error.server']],
  ['API 404', { lookupStatus: 404 }, en['news.article.error.server']],
])('explains a failed lookup: %s', async (_name, options, message) => {
  serve(options);
  const { alert, browser } = spies();
  initialUrl = url('first');
  await launch();
  await tabs();
  await pause();
  expect(alert).toHaveBeenCalledWith(
    en['news.article.error.title'],
    message,
    expect.any(Array),
  );
  expect(browser).not.toHaveBeenCalled();

  const buttons = alert.mock.calls[0][2]!;
  await act(async () => buttons[1].onPress?.());
  expect(browser).toHaveBeenCalledWith(url('first'));

  jest.mocked(globalThis.fetch).mockRestore();
  serve();
  await act(async () => buttons[2].onPress?.());
  expect(await text(11)).toBeOnTheScreen();
});

it.each<[string, Options]>([
  ['offline', { offline: true }],
  ['the server fails', { lookupStatus: 500 }],
])('opens the cached article when %s', async (_name, options) => {
  const file = await readThenClose();
  serve({ ...options, articleStatus: options.lookupStatus });
  await launch(file);
  expect(await text(11)).toBeOnTheScreen();
});

it('does not use the cache when the API rejects the lookup', async () => {
  const file = await readThenClose();
  serve({ lookupStatus: 404 });
  const { alert } = spies();
  await launch(file);
  await tabs();
  await pause();
  expect(alert).toHaveBeenCalled();
  expect(screen.queryByText('Full text of article 11.')).toBeNull();
});

it('returns to the previous article with Back', async () => {
  // Jest runs the iOS BackHandler stub, so Android's Back is simulated.
  const back: Parameters<typeof BackHandler.addEventListener>[1][] = [];
  jest
    .spyOn(BackHandler, 'addEventListener')
    .mockImplementation((_event, handler) => {
      back.push(handler);
      return { remove: () => back.splice(back.indexOf(handler), 1) };
    });
  serve();
  initialUrl = url('first');
  await launch();
  await text(11);
  await emit(url('second'));
  await text(22);
  await act(async () => {
    [...back].reverse().some(handler => handler({} as never) === true);
  });
  expect(await text(11)).toBeOnTheScreen();
  expect(screen.queryByText('Full text of article 22.')).toBeNull();
});

/** Puts data in the app's stores, as earlier use of the app would have. */
async function store(
  contents: { feed?: number[]; opened?: number[]; saved?: number[] },
  slug = 'first',
) {
  const file = createRawTestDatabase();
  const db = createTestDatabase(file);
  await runMigrations(db);
  const cache = createNewsCacheRepository(db);
  const bookmarks = createBookmarksRepository(db);
  const article = (id: number) =>
    mapWordPressArticle({ ...makeWordPressArticle(id), link: url(slug) })!;
  await cache.replaceFeed(
    (contents.feed ?? []).map(
      id => mapWordPressPost({ ...makeWordPressPost(id), link: url(slug) })!,
    ),
  );
  for (const id of contents.opened ?? []) {
    await cache.putArticle(article(id));
  }
  for (const id of contents.saved ?? []) {
    await bookmarks.add(article(id));
  }
  return file;
}

const byIdRequests = (fetchMock: jest.SpyInstance, id: number) =>
  fetchMock.mock.calls.filter(call =>
    new URL((call[0] as Request).url).pathname.endsWith(`/posts/${id}`),
  );

const renamed = { posts: [], feedFails: true };

describe('a renamed article', () => {
  it.each<[string, Parameters<typeof store>[0]]>([
    ['only seen in the feed', { feed: [11] }],
    ['opened before', { opened: [11] }],
    ['saved', { saved: [11] }],
  ])('opens by its ID when %s, with one request', async (_name, contents) => {
    const file = await store(contents, 'old-address');
    const fetchMock = serve(renamed);
    const { browser } = spies();
    initialUrl = url('old-address');
    await launch(file);
    expect(await text(11)).toBeOnTheScreen();
    expect(byIdRequests(fetchMock, 11)).toHaveLength(1);
    expect(browser).not.toHaveBeenCalled();
  });

  it('is "not available" after a real 404, without asking twice', async () => {
    const file = await store({ saved: [11] }, 'old-address');
    const fetchMock = serve({ ...renamed, articleStatus: 404 });
    initialUrl = url('old-address');
    await launch(file);
    expect(await notFound()).toBeOnTheScreen();
    await pause();
    expect(byIdRequests(fetchMock, 11)).toHaveLength(1);
  });

  it.each<[string, FakeWordPressReply, string]>([
    ['no network', 'network-error', en['news.article.error.network']],
    ['a JSON 500', { status: 500 }, en['news.article.error.server']],
    [
      'an HTML 500',
      { status: 500, html: '<h1>Error</h1>' },
      en['news.article.error.server'],
    ],
    [
      'an HTML 404',
      { status: 404, html: '<h1>Blocked</h1>' },
      en['news.article.error.server'],
    ],
    [
      'an HTML page with status 200',
      { html: '<h1>Hello</h1>' },
      en['news.article.error.server'],
    ],
  ])('is not called deleted after %s', async (_name, reply, message) => {
    const file = await store({ feed: [11] }, 'old-address');
    serve({ ...renamed, articleReply: reply });
    const { alert } = spies();
    initialUrl = url('old-address');
    await launch(file);
    await tabs();
    await pause();
    expect(alert).toHaveBeenCalledWith(
      en['news.article.error.title'],
      message,
      expect.any(Array),
    );
    expect(screen.queryByText(en['news.article.notFound.title'])).toBeNull();
  });

  it('goes to the browser without an ID request when never seen', async () => {
    const fetchMock = serve(renamed);
    const { browser } = spies();
    initialUrl = url('old-address');
    await launch();
    await tabs();
    await pause();
    expect(browser).toHaveBeenCalledWith(url('old-address'));
    expect(byIdRequests(fetchMock, 11)).toHaveLength(0);
  });
});

describe('offline', () => {
  const expectNetworkAlert = async (
    file: DatabaseSync,
    alert: jest.SpyInstance,
  ) => {
    await launch(file);
    await tabs();
    await pause();
    expect(alert).toHaveBeenCalledWith(
      en['news.article.error.title'],
      en['news.article.error.network'],
      expect.any(Array),
    );
    expect(screen.queryByText(/Full text of article/)).toBeNull();
  };

  it('does not open a post that was only in the feed', async () => {
    const file = await store({ feed: [11] });
    serve({ offline: true });
    const { alert } = spies();
    initialUrl = url('first');
    await expectNetworkAlert(file, alert);
  });

  it('opens a saved article from its bookmark', async () => {
    const file = await store({ saved: [11] });
    serve({ offline: true });
    const { alert } = spies();
    initialUrl = url('first');
    await launch(file);
    expect(await text(11)).toBeOnTheScreen();
    expect(alert).not.toHaveBeenCalled();
  });

  it('chooses neither when two stored articles have the address', async () => {
    const file = await store({ opened: [11], saved: [22] });
    serve({ offline: true });
    const { alert } = spies();
    initialUrl = url('first');
    await expectNetworkAlert(file, alert);
  });
});

describe('error answers to the lookup', () => {
  it.each<[string, FakeWordPressReply]>([
    ['a JSON 408', { status: 408, body: {} }],
    ['a JSON 429', { status: 429, body: {} }],
    ['an HTML 403', { status: 403, html: '<h1>Blocked</h1>' }],
    ['an HTML 502', { status: 502, html: '<h1>Bad gateway</h1>' }],
  ])('uses the saved copy after %s', async (_name, reply) => {
    const file = await store({ saved: [11] });
    serve({ lookupReply: reply, feedFails: true });
    initialUrl = url('first');
    await launch(file);
    expect(await text(11)).toBeOnTheScreen();
  });

  it('does not use it after a JSON 403', async () => {
    const file = await store({ saved: [11] });
    serve({ lookupStatus: 403, feedFails: true });
    const { alert } = spies();
    initialUrl = url('first');
    await launch(file);
    await tabs();
    await pause();
    expect(alert).toHaveBeenCalled();
    expect(screen.queryByText('Full text of article 11.')).toBeNull();
  });
});

it('ignores a child page that shares the slug', async () => {
  serve({ childPages: ['first'] });
  initialUrl = url('first');
  await launch();
  expect(await text(11)).toBeOnTheScreen();
});

it('ignores the buttons of an alert that a newer link replaced', async () => {
  const fetchMock = serve({ failSlug: 'first' });
  const { alert, browser } = spies();
  initialUrl = url('first');
  await launch();
  await tabs();
  await pause();
  const [, openButton, retryButton] = alert.mock.calls[0][2]!;

  await emit(url('second'));
  await text(22);
  const requests = lookups(fetchMock).length;
  await act(async () => {
    openButton.onPress?.();
    retryButton.onPress?.();
  });
  await pause();

  expect(browser).not.toHaveBeenCalled();
  expect(lookups(fetchMock)).toHaveLength(requests);
  expect(screen.getByText('Full text of article 22.')).toBeOnTheScreen();
});

const held = () => {
  let release = () => {};
  const until = new Promise<void>(resolve => {
    release = resolve;
  });
  return { until, release: () => act(async () => release()) };
};

it('lets only the newest of two overlapping links navigate', async () => {
  const { until, release } = held();
  serve({ hold: { slug: 'first', until } });
  await launch();
  await tabs();
  await emit(url('first'));
  await emit(url('second'));
  await text(22);
  await release();
  await pause();
  expect(screen.getByText('Full text of article 22.')).toBeOnTheScreen();
  expect(screen.queryByText('Full text of article 11.')).toBeNull();
});

it('opens nothing after the spinner is dismissed', async () => {
  const { until, release } = held();
  serve({ hold: { slug: 'first', until } });
  const { alert, browser } = spies();
  await launch();
  await tabs();
  await emit(url('first'));
  const spinner = screen.getByLabelText(en['news.article.loading']);
  await fireEvent(spinner, 'requestClose');
  await release();
  await pause();
  expect(screen.queryByText(/Full text of article/)).toBeNull();
  expect(screen.queryByLabelText(en['news.article.loading'])).toBeNull();
  expect(alert).not.toHaveBeenCalled();
  expect(browser).not.toHaveBeenCalled();
});
