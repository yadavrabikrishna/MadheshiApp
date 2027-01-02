/**
 * Issue #158: side safe-area insets, the Calculator Settings keyboard handling
 * and the update progress banner, on the real app with non-zero insets. Jest
 * checks the styles the screens ask for, not real pixels or the real Android
 * keyboard: device verification is still required.
 */
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { Keyboard, StyleSheet, type TextInputInstance } from 'react-native';

import { setPlayUpdates } from '../src/features/appUpdate';
import { en } from '../src/i18n/resources/en';
import { INSTALL_STATUS, createFakePlay } from '../src/test-utils/fakePlay';
import {
  installFakeWordPress,
  makeWordPressArticle,
  makeWordPressPost,
} from '../src/test-utils/fakeWordPress';
import { launchApp } from '../src/test-utils/launchApp';
import { themes } from '../src/theme';
import { openCalculators } from '../src/test-utils/openCalculators';

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
let mockInsets = NO_INSETS;
let mockKeyboardForm: {
  containerRef: { current: unknown };
  scrollRef: { current: unknown };
};
const mockScrollTo = jest.fn();

jest.mock('react-native-safe-area-context', () => {
  const mock = require('react-native-safe-area-context/jest/mock').default;
  const { createElement } = require('react');
  return {
    ...mock,
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      createElement(
        mock.SafeAreaProvider,
        {
          initialMetrics: {
            frame: { x: 0, y: 0, width: 800, height: 360 },
            insets: mockInsets,
          },
        },
        children,
      ),
  };
});

// The real hook, with its refs exposed so the test can provide measurements
// (Jest has no layout).
jest.mock('../src/components/common/useKeyboardAwareForm', () => {
  const actual = jest.requireActual(
    '../src/components/common/useKeyboardAwareForm',
  );
  return {
    ...actual,
    useKeyboardAwareForm: () => {
      const form = actual.useKeyboardAwareForm();
      mockKeyboardForm = form;
      return {
        ...form,
        onFieldFocus: (input: TextInputInstance | null) => {
          if (input) {
            // The field sits at window y 500, below the keyboard.
            (input as unknown as { measureInWindow: unknown }).measureInWindow =
              (cb: (...box: number[]) => void) => cb(0, 500, 300, 48);
          }
          form.onFieldFocus(input);
        },
      };
    },
  };
});

jest.mock('../src/storage/database', () => ({
  openDatabase: () => {
    throw new Error('The native database must not be used in tests');
  },
}));

jest.setTimeout(60000);

const POST_ID = 77;

beforeEach(() => {
  mockInsets = NO_INSETS;
  mockScrollTo.mockClear();
  installFakeWordPress(request =>
    request.postId === null
      ? { body: [makeWordPressPost(POST_ID)], totalPages: 1 }
      : { body: makeWordPressArticle(request.postId) },
  );
});

afterEach(() => {
  setPlayUpdates();
  jest.restoreAllMocks();
});

type App = Awaited<ReturnType<typeof launchApp>>;

const tab = (app: App, name: string) =>
  app.user.press(
    screen.getByRole('button', { name: new RegExp(`^${name}, tab`) }),
  );

const styleOf = (testID: string, prop = 'style') =>
  StyleSheet.flatten(screen.getByTestId(testID).props[prop]);

const contentOf = (testID: string) => styleOf(testID, 'contentContainerStyle');

const sides = (left: number, right: number) => ({
  paddingLeft: left,
  paddingRight: right,
});

async function openCalculatorSettings(app: App) {
  await tab(app, 'Settings');
  await app.user.press(
    screen.getByRole('button', { name: en['calculatorSettings.title'] }),
  );
}

describe.each([
  ['portrait, no side insets', NO_INSETS],
  ['landscape, cutout on the left', { ...NO_INSETS, left: 44, bottom: 24 }],
  ['landscape, navigation on the right', { ...NO_INSETS, right: 48 }],
])('side safe areas: %s', (_, insets) => {
  const expected = () => sides(16 + insets.left, 16 + insets.right);

  beforeEach(() => {
    mockInsets = insets;
  });

  it('pads the Calculator tabs and content once', async () => {
    const app = await launchApp();
    await openCalculators(app.user);
    const inner = sides(insets.left, insets.right);
    expect(styleOf('calculator-content')).toMatchObject(inner);
    expect(
      StyleSheet.flatten(
        screen.getByLabelText(en['calculator.tabs.label']).props.style,
      ),
    ).toMatchObject(inner);
  });

  it('pads Settings and Calculator Settings, including the footer', async () => {
    const app = await launchApp();
    await tab(app, 'Settings');
    expect(contentOf('settings-scroll')).toMatchObject(expected());

    await app.user.press(
      screen.getByRole('button', { name: en['calculatorSettings.title'] }),
    );
    expect(contentOf('calculator-settings-scroll')).toMatchObject(expected());
    expect(styleOf('calculator-settings-footer')).toMatchObject({
      ...expected(),
      paddingBottom: 16 + insets.bottom,
    });
  });

  it('pads the News list, article and saved articles', async () => {
    const app = await launchApp();
    await tab(app, 'News');
    // Home can already show the same headline, so wait for the News list itself.
    await screen.findByTestId('news-feed-list');
    await screen.findByText(`Test headline ${POST_ID}`);
    expect(contentOf('news-feed-list')).toMatchObject(expected());

    await app.user.press(
      screen.getByRole('button', {
        name: new RegExp(`^Test headline ${POST_ID}`),
      }),
    );
    await screen.findByTestId('article-scroll');
    expect(contentOf('article-scroll')).toMatchObject(expected());

    await act(async () =>
      app.navigationRef.navigate('News', { screen: 'SavedArticles' }),
    );
    await screen.findByTestId('saved-articles-list');
    expect(contentOf('saved-articles-list')).toMatchObject(expected());
  });
});

describe('Calculator Settings with the keyboard open', () => {
  const listeners: Record<string, ((event?: unknown) => void)[]> = {};

  beforeEach(() => {
    mockInsets = { ...NO_INSETS, bottom: 48 };
    for (const key of Object.keys(listeners)) {
      delete listeners[key];
    }
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      event: string,
      handler: (e?: unknown) => void,
    ) => {
      (listeners[event] ??= []).push(handler);
      return { remove: () => undefined };
    }) as unknown as typeof Keyboard.addListener);
    jest.spyOn(Keyboard, 'metrics').mockReturnValue(undefined);
  });

  const emit = (suffix: 'Show' | 'Hide', event?: unknown) =>
    act(async () => {
      for (const [name, handlers] of Object.entries(listeners)) {
        if (name.endsWith(suffix)) {
          handlers.forEach(handler => handler(event));
        }
      }
    });

  it('keeps the footer above the keyboard and scrolls to the rate field', async () => {
    const app = await launchApp();
    await openCalculatorSettings(app);
    // The screen occupies window y 80..720; the list ends above the footer.
    Object.assign(mockKeyboardForm.containerRef.current as object, {
      measureInWindow: (cb: (...box: number[]) => void) => cb(0, 80, 360, 640),
    });
    Object.assign(mockKeyboardForm.scrollRef.current as object, {
      measureInWindow: (cb: (...box: number[]) => void) => cb(0, 80, 360, 320),
      scrollTo: mockScrollTo,
    });
    const section = within(screen.getByTestId('interest-rate-section-simple'));
    await app.user.press(
      section.getByRole('radio', { name: en['interestRate.mode.rupees'] }),
    );
    await app.user.press(section.getByRole('radio', { name: 'Custom' }));

    await emit('Show', { endCoordinates: { screenY: 450 } });
    expect(styleOf('calculator-settings').paddingBottom).toBe(270);
    expect(styleOf('calculator-settings-footer').paddingBottom).toBe(16);

    await fireEvent(section.getByLabelText('Custom amount'), 'focus');
    // Field bottom 500 + 48 + 24 margin, list bottom 80 + 320.
    expect(mockScrollTo).toHaveBeenCalledWith({ y: 172, animated: true });
    expect(
      screen.getByRole('button', { name: en['calculatorSettings.save'] }),
    ).toBeOnTheScreen();

    await emit('Hide');
    expect(styleOf('calculator-settings').paddingBottom).toBe(0);
    expect(styleOf('calculator-settings-footer').paddingBottom).toBe(64);
  });
});

/** Jest has no layout engine: report a view's height as Android would. */
const layOut = (testID: string, height: number) =>
  fireEvent(
    screen.getByTestId(testID, { includeHiddenElements: true }),
    'layout',
    {
      nativeEvent: { layout: { x: 0, y: 0, width: 360, height } },
    },
  );

async function startDownload(
  app: App,
  play: ReturnType<typeof createFakePlay>,
) {
  const prompt = await screen.findByTestId('update-prompt');
  await app.user.press(
    within(prompt).getByRole('button', { name: 'Update Now' }),
  );
  await act(async () => play.emitResult('accepted'));
  await act(async () =>
    play.emitInstall({
      status: INSTALL_STATUS.DOWNLOADING,
      bytesDownloaded: 500,
    }),
  );
}

// Every height below is arbitrary on purpose: the banner must follow whatever
// is measured, not an assumed tab bar or footer size.
describe('update progress banner', () => {
  const bannerBottom = () => styleOf('update-progress').bottom as number;

  async function launchDownloading() {
    const play = createFakePlay();
    setPlayUpdates(play);
    const app = await launchApp();
    await startDownload(app, play);
    return app;
  }

  it.each([73, 97, 140])(
    'sits above a tab bar measured at %i',
    async height => {
      mockInsets = { ...NO_INSETS, bottom: 24 };
      await launchDownloading();
      await layOut('tab-bar-measure', height);
      expect(bannerBottom()).toBeGreaterThan(height);
      expect(bannerBottom()).toBeLessThanOrEqual(height + 16);
    },
  );

  it.each([80, 128, 190])(
    'sits above a Calculator Settings footer measured at %i, then returns',
    async footer => {
      mockInsets = { ...NO_INSETS, bottom: 48 };
      const app = await launchDownloading();
      await layOut('tab-bar-measure', 70);
      const overTabBar = bannerBottom();

      await tab(app, 'Settings');
      await app.user.press(
        screen.getByRole('button', { name: en['calculatorSettings.title'] }),
      );
      await layOut('calculator-settings-footer', footer);
      expect(bannerBottom()).toBeGreaterThan(footer);

      await app.user.press(
        screen.getByRole('button', { name: en['calculatorSettings.cancel'] }),
      );
      expect(bannerBottom()).toBe(overTabBar);
    },
  );

  it('leaves the tab bar its own background colour', async () => {
    await launchApp();
    let node = screen.getByTestId('tab-bar-measure', {
      includeHiddenElements: true,
    }).parent;
    while (node && !StyleSheet.flatten(node.props.style)?.backgroundColor) {
      node = node.parent;
    }
    expect(StyleSheet.flatten(node!.props.style).backgroundColor).toBe(
      themes.light.colors.surface,
    );
  });

  it('keeps clear of the side insets', async () => {
    mockInsets = { ...NO_INSETS, left: 44, right: 48 };
    await launchDownloading();
    expect(styleOf('update-progress')).toMatchObject({
      left: 16 + 44,
      right: 16 + 48,
    });
  });

  it('stays above the system inset before anything is measured', async () => {
    mockInsets = { ...NO_INSETS, bottom: 48 };
    await launchDownloading();
    expect(bannerBottom()).toBeGreaterThan(48);
  });
});
