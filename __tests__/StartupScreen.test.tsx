/**
 * Issue #114: the Startup screen setting. Runs the real app on a Node SQLite test
 * database; "restarting" unmounts and launches again on the same database. The
 * saved choice only decides which tab the navigator mounts on (cold start).
 */
import { act, screen, within } from '@testing-library/react-native';
import type { DatabaseSync } from 'node:sqlite';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import { runMigrations } from '../src/storage/migrations';
import { createPreferencesRepository } from '../src/storage/preferencesRepository';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../src/test-utils/createTestDatabase';
import { installFakeWordPress } from '../src/test-utils/fakeWordPress';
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

beforeEach(() => {
  installFakeWordPress(() => ({ body: [], totalPages: 1 }));
});

afterEach(() => jest.restoreAllMocks());

const TABS = ['Home', 'News', 'Tools', 'Settings'] as const;
/** The Tools tab is still saved as `Calculator`. */
const label = (saved: string) => (saved === 'Calculator' ? 'Tools' : saved);

const tab = (name: string, selected?: boolean) =>
  screen.getByRole('button', {
    name: new RegExp(`^${name}, tab`),
    selected,
  });

const selectedTab = () =>
  TABS.filter(
    name =>
      screen.getByRole('button', { name: new RegExp(`^${name}, tab`) }).props
        .accessibilityState?.selected,
  );

/** Prepare a database as an earlier app run would have left it. */
async function databaseWith(startupScreen?: string) {
  const database = createRawTestDatabase();
  const db = createTestDatabase(database);
  await runMigrations(db);
  if (startupScreen !== undefined) {
    await db.executeAsync(
      "INSERT INTO preferences (key, value, updated_at) VALUES ('startupScreen', ?, 0)",
      [startupScreen],
    );
  }
  return database;
}

const savedValue = (database: DatabaseSync) =>
  (
    database
      .prepare("SELECT value FROM preferences WHERE key = 'startupScreen'")
      .get() as { value: string } | undefined
  )?.value;

async function restart(database: DatabaseSync) {
  await act(async () => {
    screen.unmount();
  });
  return launchApp({ database });
}

describe('cold start routing', () => {
  it('opens Home for a new installation (nothing saved)', async () => {
    await launchApp();
    expect(selectedTab()).toEqual(['Home']);
    expect(screen.getByTestId('home-scroll')).toBeOnTheScreen();
  });

  it('opens Home for an existing installation that saved other preferences only', async () => {
    const database = await databaseWith();
    const db = createTestDatabase(database);
    await createPreferencesRepository(db).saveTheme('dark');
    await launchApp({ database });
    expect(selectedTab()).toEqual(['Home']);
  });

  it.each(['News', 'Calculator', 'Home'] as const)(
    'opens %s when it is the saved startup screen',
    async saved => {
      await launchApp({ database: await databaseWith(saved) });
      expect(selectedTab()).toEqual([label(saved)]);
    },
  );

  it.each(['Settings', 'SavedArticles', 'ArticleDetail', 'news', '', 'null'])(
    'falls back to Home for an invalid or unavailable saved value %p',
    async value => {
      await launchApp({ database: await databaseWith(value) });
      expect(selectedTab()).toEqual(['Home']);
    },
  );

  it('keeps the four bottom tabs, in order, whatever the startup screen', async () => {
    await launchApp({ database: await databaseWith('Calculator') });
    expect(
      screen
        .getAllByRole('button', { name: /, tab, \d of \d/ })
        .map(node => node.props.accessibilityLabel.split(',')[0]),
    ).toEqual([...TABS]);
  });
});

describe('Settings', () => {
  const group = () => screen.getByLabelText(en['settings.startupScreen']);

  it('offers exactly Home, News and Calculator, with Home selected by default', async () => {
    const { user } = await launchApp();
    await user.press(tab('Settings'));
    expect(
      within(group())
        .getAllByRole('radio')
        .map(radio => radio.props.accessibilityLabel ?? radio.props.children),
    ).toHaveLength(3);
    ['Home', 'News', 'Tools'].forEach(name =>
      expect(within(group()).getByRole('radio', { name })).toBeOnTheScreen(),
    );
    expect(
      within(group()).getByRole('radio', { name: 'Home', selected: true }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(en['settings.startupScreen.description']),
    ).toBeOnTheScreen();
  });

  it.each(['News', 'Calculator'] as const)(
    'saves %s and opens it on the next cold start only',
    async choice => {
      const first = await launchApp();
      await first.user.press(tab('Settings'));
      await first.user.press(
        within(group()).getByRole('radio', { name: label(choice) }),
      );
      expect(
        within(group()).getByRole('radio', {
          name: label(choice),
          selected: true,
        }),
      ).toBeOnTheScreen();
      // Choosing it does not move the running app.
      expect(selectedTab()).toEqual(['Settings']);
      expect(savedValue(first.database)).toBe(choice);

      await restart(first.database);
      expect(selectedTab()).toEqual([label(choice)]);
    },
  );

  it('shows the saved choice as selected after a restart', async () => {
    const { user } = await launchApp({ database: await databaseWith('News') });
    await user.press(tab('Settings'));
    expect(
      within(group()).getByRole('radio', { name: 'News', selected: true }),
    ).toBeOnTheScreen();
  });

  it('can be set back to Home', async () => {
    const first = await launchApp({ database: await databaseWith('News') });
    await first.user.press(tab('Settings'));
    await first.user.press(
      within(group()).getByRole('radio', { name: 'Home' }),
    );
    expect(savedValue(first.database)).toBe('Home');
    await restart(first.database);
    expect(selectedTab()).toEqual(['Home']);
  });

  it('localizes the setting and the options in Nepali', async () => {
    const { user } = await launchApp();
    await user.press(tab('Settings'));
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    expect(screen.getByText(np['settings.startupScreen'])).toBeOnTheScreen();
    expect(
      screen.getByText(np['settings.startupScreen.description']),
    ).toBeOnTheScreen();
    const nepali = screen.getByLabelText(np['settings.startupScreen']);
    [np['tabs.home'], np['tabs.news'], np['tabs.tools']].forEach(name =>
      expect(within(nepali).getByRole('radio', { name })).toBeOnTheScreen(),
    );
  });
});

describe('normal navigation is unaffected', () => {
  it('lets the user switch tabs freely after starting on the saved tab, without changing the preference', async () => {
    const database = await databaseWith('Calculator');
    const { user } = await launchApp({ database });
    expect(selectedTab()).toEqual(['Tools']);

    for (const name of ['Home', 'News', 'Settings', 'Tools', 'Home']) {
      await user.press(tab(name));
      expect(selectedTab()).toEqual([name]);
    }
    expect(savedValue(database)).toBe('Calculator');
  });

  it('does not pull the user back to the startup tab when the setting changes while running', async () => {
    const { user } = await launchApp({ database: await databaseWith('News') });
    await user.press(tab('Home'));
    await user.press(tab('Settings'));
    await user.press(screen.getByRole('radio', { name: 'Tools' }));
    expect(selectedTab()).toEqual(['Settings']);
    await user.press(tab('Home'));
    expect(selectedTab()).toEqual(['Home']);
    expect(screen.getByTestId('home-scroll')).toBeOnTheScreen();
  });

  it('keeps Home shortcuts working when starting on another tab', async () => {
    const { user } = await launchApp({ database: await databaseWith('News') });
    await user.press(tab('Home'));
    await user.press(screen.getByTestId('quick-tool-age'));
    expect(selectedTab()).toEqual(['Tools']);
  });
});
