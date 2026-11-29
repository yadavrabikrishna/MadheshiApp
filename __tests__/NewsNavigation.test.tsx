/**
 * News navigation (Issue #86): the News tab holds a nested stack (NewsList and
 * ArticleDetail). The real app navigator, Redux store, i18n and header run on a
 * real (Node) SQLite database. Hardware Back is SIMULATED here through
 * React Navigation's `goBack()` / `BackHandler`; nothing in this file runs on an
 * Android device.
 *
 * The production News list has no articles yet, so article navigation is driven
 * by a navigation ref and a test-only article id (a fixture), never by fake news.
 */
import { BackHandler } from 'react-native';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import {
  CommonActions,
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppBootstrap } from '../src/app';
import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import { AppNavigator } from '../src/navigation/AppNavigator';
import type { RootTabParamList } from '../src/navigation/navigation.types';
import { runMigrations } from '../src/storage/migrations';
import { createPreferencesRepository } from '../src/storage/preferencesRepository';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../src/test-utils/createTestDatabase';
import { PLACEHOLDER_ARTICLE_ID } from '../src/screens/News/placeholderArticle';
import { getNavigationTheme, themes } from '../src/theme';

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

// Test fixture: a WordPress post ID. Not production content.
const FIXTURE_ARTICLE_ID = 4242;
const OTHER_FIXTURE_ARTICLE_ID = 7;

const TAB_ORDER = ['Home', 'News', 'Calculator', 'Settings'];

// A fresh ref per launch, so no navigation state leaks between tests.
let navigationRef = createNavigationContainerRef<RootTabParamList>();

type User = ReturnType<typeof userEvent.setup>;

async function launch(): Promise<User> {
  navigationRef = createNavigationContainerRef<RootTabParamList>();
  const file = createRawTestDatabase();
  const user = userEvent.setup();
  await render(
    <SafeAreaProvider>
      <AppBootstrap
        initializeStorage={async () => {
          const db = createTestDatabase(file);
          await runMigrations(db);
          return createPreferencesRepository(db);
        }}
      >
        <NavigationContainer
          ref={navigationRef}
          theme={getNavigationTheme(themes.light)}
        >
          <AppNavigator />
        </NavigationContainer>
      </AppBootstrap>
    </SafeAreaProvider>,
  );
  await screen.findByRole('button', { name: /, tab, 1 of 4/ });
  return user;
}

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

/** The News stack's own state, read from the live navigation container. */
function newsStackState() {
  const tabs = navigationRef.getRootState()?.routes[0].state;
  const news = tabs?.routes.find(route => route.name === 'News');
  return news?.state;
}

const currentNewsRoute = () => {
  const state = newsStackState();
  return state?.routes[state.index ?? 0];
};

async function openArticle(articleId: number) {
  await act(async () => {
    navigationRef.dispatch(
      CommonActions.navigate('News', {
        screen: 'ArticleDetail',
        params: { articleId },
      }),
    );
  });
}

const goBack = () =>
  act(async () => {
    navigationRef.goBack();
  });

type TreeNode = {
  type?: string;
  props?: Record<string, unknown>;
  children?: (TreeNode | string)[] | null;
};

const isNode = (node: TreeNode | string | undefined): node is TreeNode =>
  typeof node === 'object' && node !== null;

function labelsIn(node: TreeNode): string[] {
  const own = node.props?.accessibilityLabel;
  const labels = typeof own === 'string' ? [own] : [];
  for (const child of node.children ?? []) {
    if (isNode(child)) {
      labels.push(...labelsIn(child));
    }
  }
  return labels;
}

interface DrawnHeader {
  title: string;
  /** accessibility labels of the controls in the header's right-hand area */
  actions: string[];
}

/**
 * The headers drawn by native stacks (the News stack) are native header-config
 * nodes, invisible to role queries. Collect, for the screens currently in front
 * (not hidden behind another one), every header that is shown.
 */
function stackHeadersInFront(): DrawnHeader[] {
  const result: DrawnHeader[] = [];
  const walk = (node: TreeNode | string | undefined) => {
    if (!isNode(node)) {
      return;
    }
    if (node.type === 'RNSScreen' && node.props?.['aria-hidden'] !== true) {
      for (const child of node.children ?? []) {
        if (
          isNode(child) &&
          child.type === 'RNSScreenStackHeaderConfig' &&
          child.props?.hidden === false
        ) {
          result.push({
            title: String(child.props?.title ?? ''),
            actions: labelsIn(child),
          });
        }
      }
    }
    for (const child of node.children ?? []) {
      walk(child);
    }
  };
  walk(screen.toJSON() as unknown as TreeNode);
  return result;
}

/** Headings from JS-drawn headers (the bottom-tab header of Home/Calculator/Settings). */
const headings = () =>
  screen.queryAllByRole('heading').map(node => node.props.children as string);

describe('News navigation', () => {
  describe('bottom tabs', () => {
    it('shows exactly four tabs, in the order Home, News, Calculator, Settings', async () => {
      await launch();

      const labels = screen
        .getAllByRole('button', { name: /, tab, \d of \d/ })
        .map(node => node.props.accessibilityLabel as string);

      expect(labels).toHaveLength(4);
      expect(labels).toEqual(
        TAB_ORDER.map((name, i) => `${name}, tab, ${i + 1} of 4`),
      );
    });

    it('registers News as the second tab and Calculator, Settings, Home unchanged', async () => {
      await launch();

      const tabs = navigationRef.getRootState()?.routes[0].state;
      expect(tabs?.routeNames).toEqual(TAB_ORDER);
    });

    it('does not add a tab when an article is opened', async () => {
      await launch();
      await openArticle(FIXTURE_ARTICLE_ID);

      expect(
        screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
      ).toHaveLength(4);
      expect(navigationRef.getRootState()?.routes[0].state?.routeNames).toEqual(
        TAB_ORDER,
      );
    });
  });

  describe('nested News stack', () => {
    it('opens the News List when the News tab is pressed', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));

      expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
      expect(screen.getByText(en['screens.news.description'])).toBeTruthy();
    });

    it('contains NewsList and ArticleDetail inside the News tab, not in the root stack', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);

      const root = navigationRef.getRootState();
      if (!root) {
        throw new Error('navigation container has no state');
      }
      // The root stack still holds only the tabs (CalculatorSettings is not opened).
      expect(root.routes.map(route => route.name)).toEqual(['Tabs']);
      expect(newsStackState()?.routes.map(route => route.name)).toEqual([
        'NewsList',
        'ArticleDetail',
      ]);
    });

    it('opens ArticleDetail with the numeric article id it was given', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);

      const route = currentNewsRoute();
      expect(route?.name).toBe('ArticleDetail');
      expect(route?.params).toEqual({ articleId: FIXTURE_ARTICLE_ID });
      expect(typeof (route?.params as { articleId: number }).articleId).toBe(
        'number',
      );
      expect(
        screen.getByText(en['news.article.placeholder'], { exact: false }),
      ).toBeTruthy();
    });

    it('passes a different id to a different article', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);
      await goBack();
      await openArticle(OTHER_FIXTURE_ARTICLE_ID);

      expect(currentNewsRoute()?.params).toEqual({
        articleId: OTHER_FIXTURE_ARTICLE_ID,
      });
    });

    it('keeps the bottom tab bar available on ArticleDetail', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);

      expect(
        screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
      ).toHaveLength(4);
      // Configuration level only; whether the bar is visible on a device is a
      // manual Android check.
    });
  });

  describe('back navigation', () => {
    it('goBack() returns from ArticleDetail to NewsList', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);

      await goBack();

      expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
      expect(newsStackState()?.routes).toHaveLength(1);
    });

    it('simulated hardware Back (BackHandler) returns from ArticleDetail to NewsList', async () => {
      // Jest runs the iOS BackHandler stub, which never fires. Capture the
      // 'hardwareBackPress' handlers React Navigation registers and invoke them
      // the way Android would. This is a SIMULATION, not a device test.
      const handlers: ((...args: never[]) => boolean | null | undefined)[] = [];
      const addListener = jest
        .spyOn(BackHandler, 'addEventListener')
        .mockImplementation((_event, handler) => {
          handlers.push(handler);
          return {
            remove: () => handlers.splice(handlers.indexOf(handler), 1),
          };
        });

      try {
        const user = await launch();
        await user.press(bottomTab('News'));
        await openArticle(FIXTURE_ARTICLE_ID);
        expect(navigationRef.getCurrentRoute()?.name).toBe('ArticleDetail');
        expect(handlers.length).toBeGreaterThan(0);

        await act(async () => {
          // Android calls the most recently added handler first, until one returns true.
          [...handlers]
            .reverse()
            .some(
              handler =>
                (handler as () => boolean | null | undefined)() === true,
            );
        });

        expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
        expect(newsStackState()?.routes).toHaveLength(1);
      } finally {
        addListener.mockRestore();
      }
    });

    it('pressing the already-focused News tab on ArticleDetail returns to NewsList', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);
      expect(navigationRef.getCurrentRoute()?.name).toBe('ArticleDetail');

      await user.press(bottomTab('News'));

      expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
      // Only the News stack was reset: the tabs and their order are untouched.
      expect(navigationRef.getRootState()?.routes[0].state?.routeNames).toEqual(
        TAB_ORDER,
      );
      expect(navigationRef.getRootState()?.routes[0].state?.index).toBe(1);
    });

    it('keeps News on ArticleDetail when switching to another tab and back', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);

      await user.press(bottomTab('Settings'));
      expect(navigationRef.getCurrentRoute()?.name).toBe('Settings');

      await user.press(bottomTab('News'));
      // Pressing a tab that is NOT focused keeps that tab's stack as it was.
      expect(navigationRef.getCurrentRoute()?.name).toBe('ArticleDetail');
      expect(currentNewsRoute()?.params).toEqual({
        articleId: FIXTURE_ARTICLE_ID,
      });
    });
  });

  describe('shared header', () => {
    it('sets headerShown: false on the News tab only', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));

      // The News tab draws no JS header of its own...
      expect(headings()).toEqual([]);
      // ...the News stack draws the only header.
      expect(stackHeadersInFront().map(h => h.title)).toEqual([
        en['news.list.title'],
      ]);
    });

    it('shows exactly one shared header on News List (title, language and theme actions)', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));

      const headers = stackHeadersInFront();
      expect(headers).toHaveLength(1);
      expect(headers[0].title).toBe(en['news.list.title']);
      expect(headers[0].actions).toEqual(
        expect.arrayContaining([
          en['header.changeLanguage'],
          en['header.switchToDark'],
        ]),
      );
    });

    it('shows the shared header on ArticleDetail with the same two actions', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);

      const headers = stackHeadersInFront();
      expect(headers.map(h => h.title)).toContain(en['news.article.title']);
      const detail = headers.find(h => h.title === en['news.article.title']);
      expect(detail?.actions).toEqual(
        expect.arrayContaining([
          en['header.changeLanguage'],
          en['header.switchToDark'],
        ]),
      );
    });

    it('leaves Home, Calculator and Settings with their single tab header', async () => {
      const user = await launch();

      await user.press(bottomTab('Home'));
      expect(headings()).toEqual([en['tabs.home']]);

      await user.press(bottomTab('Calculator'));
      expect(headings()).toHaveLength(1);

      await user.press(bottomTab('Settings'));
      expect(headings()).toEqual([en['tabs.settings']]);
    });
  });

  describe('user flow (real presses, no navigation dispatch)', () => {
    const demoItem = () =>
      screen.getByRole('button', { name: en['news.list.openDemo'] });

    it('shows an accessible, labelled placeholder item on the News List', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));

      expect(demoItem()).toBeOnTheScreen();
      expect(demoItem().props.accessibilityHint).toBe(
        en['news.list.openDemoHint'],
      );
      // It is clearly a demo, not news.
      expect(screen.getByText(en['news.list.demoItemTitle'])).toBeOnTheScreen();
      expect(screen.getByText(en['news.list.demoItemNote'])).toBeOnTheScreen();
    });

    it('pressing the item opens ArticleDetail with the numeric placeholder id', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await user.press(demoItem());

      expect(navigationRef.getCurrentRoute()?.name).toBe('ArticleDetail');
      const params = currentNewsRoute()?.params as { articleId: unknown };
      expect(params).toEqual({ articleId: PLACEHOLDER_ARTICLE_ID });
      expect(typeof params.articleId).toBe('number');
      expect(
        screen.getByText(en['news.article.placeholder'], { exact: false }),
      ).toBeOnTheScreen();
      expect(
        screen.getByText(`Placeholder article ID: ${PLACEHOLDER_ARTICLE_ID}`, {
          exact: false,
        }),
      ).toBeOnTheScreen();
      // Still inside the tabs: four tabs, News focused.
      expect(
        screen.getAllByRole('button', { name: /, tab, \d of \d/ }),
      ).toHaveLength(4);
    });

    it('the visible Back button returns to the News List', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await user.press(demoItem());
      await user.press(
        screen.getByRole('button', { name: en['news.article.backToList'] }),
      );

      expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
      expect(demoItem()).toBeOnTheScreen();
    });

    it('keeps the opened article when switching tabs and returning', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await user.press(demoItem());
      await user.press(bottomTab('Home'));
      await user.press(bottomTab('News'));

      expect(navigationRef.getCurrentRoute()?.name).toBe('ArticleDetail');
      expect(currentNewsRoute()?.params).toEqual({
        articleId: PLACEHOLDER_ARTICLE_ID,
      });
    });

    it('shows the item and the Back button in Nepali with Devanagari digits', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await user.press(
        screen.getAllByRole('button', { name: /Change language/ })[0],
      );
      await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

      await user.press(
        screen.getByRole('button', { name: np['news.list.openDemo'] }),
      );
      expect(navigationRef.getCurrentRoute()?.name).toBe('ArticleDetail');
      expect(
        screen.getByText('नमुना लेखको ID: १', { exact: false }),
      ).toBeOnTheScreen();
      await user.press(
        screen.getByRole('button', { name: np['news.article.backToList'] }),
      );
      expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
    });
  });

  describe('localization', () => {
    it('updates the News List and Article Detail titles when the language changes, and back', async () => {
      const user = await launch();
      await user.press(bottomTab('News'));
      await openArticle(FIXTURE_ARTICLE_ID);
      const titles = () => stackHeadersInFront().map(h => h.title);
      expect(titles()).toContain(en['news.article.title']);

      const setLanguage = async (label: string) => {
        await user.press(
          screen.getAllByRole('button', {
            name: /Change language|भाषा/,
          })[0],
        );
        await user.press(screen.getByRole('radio', { name: label }));
      };

      await setLanguage('नेपाली');
      expect(titles()).toContain(np['news.article.title']);
      // The route params are not touched by a language change.
      expect(currentNewsRoute()?.params).toEqual({
        articleId: FIXTURE_ARTICLE_ID,
      });
      await goBack();
      expect(titles()).toContain(np['news.list.title']);

      await setLanguage('English');
      expect(titles()).toContain(en['news.list.title']);
      await openArticle(FIXTURE_ARTICLE_ID);
      expect(titles()).toContain(en['news.article.title']);
      expect(currentNewsRoute()?.params).toEqual({
        articleId: FIXTURE_ARTICLE_ID,
      });
    });

    it('has English and Nepali values for every new News string', () => {
      const keys = [
        'news.list.title',
        'news.article.title',
        'news.article.placeholder',
      ] as const;
      for (const key of keys) {
        expect(en[key].length).toBeGreaterThan(0);
        expect(np[key].length).toBeGreaterThan(0);
        expect(np[key]).not.toBe(en[key]);
      }
    });
  });
});
