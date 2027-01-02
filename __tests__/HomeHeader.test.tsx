/**
 * Issue #102: the Home screen's top header shows the localized app name
 * (Madheshi / मधेशी) while the bottom Home tab keeps its "Home" / "गृह" label.
 * Other tabs are unaffected. Runs the real app on a Node SQLite test database.
 */
import { screen, within } from '@testing-library/react-native';

import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import { launchApp } from '../src/test-utils/launchApp';
import { openCalculators } from '../src/test-utils/openCalculators';
import { headerTitles } from '../src/test-utils/headerTitles';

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

const tabButton = (label: string) =>
  screen.getByRole('button', { name: new RegExp(`^${label}, tab`) });
const tabButtons = () =>
  screen.getAllByRole('button', { name: /, tab, \d of \d/ });
const tabLabels = () =>
  tabButtons().map(node => node.props.accessibilityLabel.split(',')[0]);

/** The single top-header title (a heading). */
const headerTitle = () => {
  const titles = headerTitles();
  return titles[0];
};

async function chooseLanguage(user: App['user'], name: string) {
  // The button is labelled in the language currently shown.
  await user.press(
    screen.getByRole('button', {
      name: new RegExp(
        `^(${en['header.changeLanguage']}|${np['header.changeLanguage']})$`,
      ),
    }),
  );
  await user.press(screen.getByRole('radio', { name }));
}

describe('Home header title', () => {
  it('shows "Madheshi" in English, with the "Home" tab label unchanged', async () => {
    await launchApp();

    expect(headerTitle()).toBe('Madheshi');
    expect(en['screens.home.headerTitle']).toBe('Madheshi');
    expect(tabLabels()).toEqual(['Home', 'News', 'Tools', 'Settings']);
  });

  it('shows "मधेशी" in Nepali, with the "गृह" tab label unchanged', async () => {
    const { user } = await launchApp();
    await chooseLanguage(user, 'नेपाली');

    expect(headerTitle()).toBe('मधेशी');
    expect(np['screens.home.headerTitle']).toBe('मधेशी');
    expect(tabLabels()).toEqual(['गृह', 'समाचार', 'टुल', 'सेटिङ']);
  });

  it('updates immediately when the language changes, both ways, without a restart', async () => {
    const { user } = await launchApp();
    expect(headerTitle()).toBe('Madheshi');

    await chooseLanguage(user, 'नेपाली');
    expect(headerTitle()).toBe('मधेशी');

    await chooseLanguage(user, 'English');
    expect(headerTitle()).toBe('Madheshi');
    expect(tabLabels()[0]).toBe('Home');
  });

  it('keeps the app name out of the bottom tab bar', async () => {
    const { user } = await launchApp();
    for (const button of tabButtons()) {
      expect(button.props.accessibilityLabel).not.toMatch(/Madheshi/);
    }
    await chooseLanguage(user, 'नेपाली');
    for (const button of tabButtons()) {
      expect(button.props.accessibilityLabel).not.toMatch(/मधेशी/);
    }
    // "Home" / "गृह" is still a tab label, selected on the Home screen.
    expect(within(tabButton('गृह')).queryByText('मधेशी')).toBeNull();
  });

  it('keeps the shared header controls next to the title', async () => {
    await launchApp();
    expect(
      screen.getByRole('button', { name: 'Change language' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: /^Switch to (dark|light) theme$/ }),
    ).toBeOnTheScreen();
  });

  it("leaves the other screens' header titles alone and returns to the app name on Home", async () => {
    const { user } = await launchApp();

    await user.press(tabButton('Settings'));
    expect(headerTitle()).toBe('Settings');
    await openCalculators(user);
    // The Calculator header names the selected calculator, as before.
    expect(headerTitle()).toBe('Simple Interest');
    // News draws its own native-stack header (not queryable); its tab still works.
    await user.press(tabButton('News'));
    expect(screen.queryByText('Madheshi')).toBeNull();

    await user.press(tabButton('Home'));
    expect(headerTitle()).toBe('Madheshi');
    expect(tabLabels()).toHaveLength(4);
  });

  it('keeps the other tab titles in Nepali too', async () => {
    const { user } = await launchApp();
    await chooseLanguage(user, 'नेपाली');

    await user.press(tabButton('सेटिङ'));
    expect(headerTitle()).toBe('सेटिङ');
    await user.press(tabButton('गृह'));
    expect(headerTitle()).toBe('मधेशी');
  });
});
