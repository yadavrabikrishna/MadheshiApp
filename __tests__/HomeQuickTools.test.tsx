/**
 * Issue #105: the Home Quick Tools grid. Runs the real app on a Node SQLite test
 * database. The Interest, Age and Land shortcuts select that calculator in the
 * existing Calculator state and open the Calculator tab; Saved News opens the
 * existing Saved Articles screen in the News stack.
 */
import { act, screen } from '@testing-library/react-native';
import { CommonActions } from '@react-navigation/native';
import { StyleSheet } from 'react-native';

import { DEFAULT_ENABLED_CALCULATORS } from '../src/types/calculators';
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

beforeEach(() => {
  installFakeWordPress(() => ({ body: [], totalPages: 1 }));
});

afterEach(() => jest.restoreAllMocks());

const ORDER = ['interest', 'age', 'land', 'saved'] as const;
const EN_LABELS = [
  'Interest Calculator',
  'Age Calculator',
  'Land Calculator',
  'Saved News',
];
const NP_LABELS = ['ब्याज गणना', 'उमेर गणना', 'जग्गा नाप', 'सेभ गरिएका'];

const card = (id: (typeof ORDER)[number]) =>
  screen.getByTestId(`quick-tool-${id}`);
const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });
const heading = (name: string) => screen.getByRole('heading', { name });

async function chooseNepali(user: App['user']) {
  await user.press(
    screen.getByRole('button', { name: en['header.changeLanguage'] }),
  );
  await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
}

describe('rendering', () => {
  it('shows the four shortcuts in the approved order with the English labels', async () => {
    await launchApp();
    expect(screen.getByText(en['home.sections.quickTools'])).toBeOnTheScreen();
    expect(EN_LABELS).toEqual([
      en['home.quickTools.interest'],
      en['home.quickTools.age'],
      en['home.quickTools.land'],
      en['home.quickTools.saved'],
    ]);
    expect(
      screen
        .getAllByTestId(/^quick-tool-/)
        .map(node => node.props.testID.replace('quick-tool-', '')),
    ).toEqual([...ORDER]);
    EN_LABELS.forEach(label =>
      expect(screen.getByRole('button', { name: label })).toBeOnTheScreen(),
    );
  });

  it('lays the cards out as a wrapping two-column grid with comfortable touch targets', async () => {
    await launchApp();
    const grid = StyleSheet.flatten(
      screen.getByTestId('quick-tools-grid').props.style,
    );
    expect(grid).toMatchObject({
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    });
    ORDER.forEach(id => {
      const style = StyleSheet.flatten(card(id).props.style);
      expect(style.width).toBe('48%');
      expect(style.minHeight).toBeGreaterThanOrEqual(48);
    });
  });

  it('keeps the four bottom tabs in order and does not add a screen', async () => {
    await launchApp();
    expect(
      screen
        .getAllByRole('button', { name: /, tab, \d of \d/ })
        .map(tab => tab.props.accessibilityLabel.split(',')[0]),
    ).toEqual(['Home', 'News', 'Calculator', 'Settings']);
  });
});

describe('language and theme', () => {
  it('switches the title and all four labels to Nepali at once', async () => {
    const { user } = await launchApp();
    await chooseNepali(user);
    expect(screen.getByText(np['home.sections.quickTools'])).toBeOnTheScreen();
    NP_LABELS.forEach(label =>
      expect(screen.getByRole('button', { name: label })).toBeOnTheScreen(),
    );
    EN_LABELS.forEach(label => expect(screen.queryByText(label)).toBeNull());
    expect(NP_LABELS).toEqual([
      np['home.quickTools.interest'],
      np['home.quickTools.age'],
      np['home.quickTools.land'],
      np['home.quickTools.saved'],
    ]);
  });

  it('uses theme tokens for the cards and labels in light and dark', async () => {
    const { user } = await launchApp();
    const cardStyle = () => StyleSheet.flatten(card('interest').props.style);
    const labelColor = () =>
      StyleSheet.flatten(screen.getByText('Interest Calculator').props.style)
        .color;

    expect(cardStyle()).toMatchObject({
      backgroundColor: appColors.light.surface,
      borderColor: appColors.light.border,
    });
    expect(labelColor()).toBe(appColors.light.text);

    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(cardStyle()).toMatchObject({
      backgroundColor: appColors.dark.surface,
      borderColor: appColors.dark.border,
    });
    expect(labelColor()).toBe(appColors.dark.text);
  });
});

describe('calculator shortcuts', () => {
  it.each([
    ['interest', 'Simple Interest'],
    ['age', 'Age (BS)'],
    ['land', 'Land (Terai)'],
  ] as const)(
    'the %s shortcut opens the Calculator tab on the right calculator',
    async (id, title) => {
      const { user } = await launchApp();
      await user.press(card(id));
      expect(heading(title)).toBeOnTheScreen();
      expect(screen.queryByTestId('home-scroll')).toBeNull();
    },
  );

  it('switching shortcuts re-selects each group and Home still works afterwards', async () => {
    const { user } = await launchApp();
    await user.press(card('land'));
    expect(heading('Land (Terai)')).toBeOnTheScreen();
    await user.press(bottomTab('Home'));
    await user.press(card('age'));
    expect(heading('Age (BS)')).toBeOnTheScreen();
    await user.press(bottomTab('Home'));
    expect(screen.getByTestId('home-scroll')).toBeOnTheScreen();
    expect(card('interest')).toBeOnTheScreen();
  });

  it('keeps the calculator already open in that group', async () => {
    const { user } = await launchApp();
    await user.press(card('age'));
    await user.press(screen.getByRole('radio', { name: /AD \(Gregorian\)/ }));
    expect(heading('Age (AD)')).toBeOnTheScreen();
    await user.press(bottomTab('Home'));
    await user.press(card('age'));
    expect(heading('Age (AD)')).toBeOnTheScreen();
  });

  it('hides a shortcut whose whole group is turned off in Calculator Settings', async () => {
    const database = createRawTestDatabase();
    const db = createTestDatabase(database);
    await runMigrations(db);
    await createPreferencesRepository(db).saveCalculatorSettings({
      enabled: {
        ...DEFAULT_ENABLED_CALCULATORS,
        ageAd: false,
        ageBs: false,
        simpleInterest: true,
      },
      active: 'simpleInterest',
    });
    await launchApp({ database });
    expect(screen.queryByTestId('quick-tool-age')).toBeNull();
    ['interest', 'land', 'saved'].forEach(id =>
      expect(screen.getByTestId(`quick-tool-${id}`)).toBeOnTheScreen(),
    );
  });
});

describe('Saved News shortcut', () => {
  it('opens the existing Saved Articles screen in the News stack and Back returns to the News list', async () => {
    const { user, navigationRef } = await launchApp();
    await user.press(card('saved'));
    expect(navigationRef.getCurrentRoute()?.name).toBe('SavedArticles');
    expect(screen.getByText(en['news.saved.empty.title'])).toBeOnTheScreen();

    await act(async () => {
      navigationRef.dispatch(CommonActions.goBack());
    });
    expect(navigationRef.getCurrentRoute()?.name).toBe('NewsList');
  });
});
