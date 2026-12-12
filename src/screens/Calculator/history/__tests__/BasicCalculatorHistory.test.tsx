/**
 * Basic Calculator history (Issue #150) on the real screen, real store and
 * real SQLite: saving, persistence, ordering, restore, delete, Clear All,
 * isolation from the other four histories, and Nepali.
 */
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@testing-library/react-native';
import { Provider } from 'react-redux';

import { setLanguage } from '../../../../features/preferences';
import { en } from '../../../../i18n/resources/en';
import { np } from '../../../../i18n/resources/np';
import type { PreferencesRepository } from '../../../../storage';
import { createHistoryRepository } from '../../../../storage/historyRepository';
import { runMigrations } from '../../../../storage/migrations';
import { createAppStore } from '../../../../store';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../../../test-utils/createTestDatabase';
import { BasicCalculatorView } from '../../BasicCalculator/BasicCalculatorView';
import { TeraiLandView } from '../../LandCalculator/TeraiLandView';
import { SimpleInterestView } from '../../InterestCalculator/SimpleInterestView';
import { AdAgeView } from '../../AgeCalculator/AdAgeView';

jest.setTimeout(30000);

type Raw = ReturnType<typeof createRawTestDatabase>;
type User = ReturnType<typeof userEvent.setup>;

async function makeDevice() {
  const raw = createRawTestDatabase();
  await runMigrations(createTestDatabase(raw));
  return raw;
}
const repoOf = (raw: Raw) => createHistoryRepository(createTestDatabase(raw));

async function open(
  raw: Raw,
  View: () => React.JSX.Element = BasicCalculatorView,
) {
  const store = createAppStore({
    preferencesRepository: {
      saveLanguage: jest.fn().mockResolvedValue(undefined),
      saveTheme: jest.fn().mockResolvedValue(undefined),
      saveInterestRateConfig: jest.fn().mockResolvedValue(undefined),
    } as unknown as PreferencesRepository,
    historyRepository: repoOf(raw),
    getSystemTheme: () => 'light',
  });
  const user = userEvent.setup();
  const view = await render(
    <Provider store={store}>
      <View />
    </Provider>,
  );
  return { store, user, view };
}

const key = (name: string) => screen.getByTestId(`calculator-key-${name}`);
async function type(user: User, keys: string[]) {
  for (const k of keys) {
    await user.press(key(k));
  }
}
const expression = () => screen.getByTestId('calculator-expression');
const result = () => screen.getByTestId('calculator-result');
const rows = () => screen.queryAllByTestId('history-basicCalculator-entry');
const openHistory = (user: User, title = en['history.title']) =>
  user.press(screen.getByRole('button', { name: title }));

describe('Basic Calculator history', () => {
  it('saves a finished calculation, lists oldest first, and survives a restart', async () => {
    const raw = await makeDevice();
    const first = await open(raw);
    await type(first.user, ['1', '2', '+', '3', 'equals']);
    await new Promise(resolve => setTimeout(resolve, 5));
    await type(first.user, ['clear', '9', '×', '2', 'equals']);
    await waitFor(async () =>
      expect((await repoOf(raw).list('basicCalculator')).length).toBe(2),
    );
    await first.view.unmount();

    const second = await open(raw);
    await openHistory(second.user);
    await waitFor(() => expect(rows().length).toBe(2));
    // Oldest at the top, newest at the bottom.
    expect(within(rows()[0]).getByText(/12 \+ 3 = 15/)).toBeOnTheScreen();
    expect(within(rows()[1]).getByText(/9 × 2 = 18/)).toBeOnTheScreen();
  });

  it('does not save incomplete, erroring or live (un-finished) calculations', async () => {
    const raw = await makeDevice();
    const { user } = await open(raw);
    await type(user, ['5', '+']);
    await type(user, ['equals']);
    await type(user, ['clear', '5', '÷', '0', 'equals']);
    await type(user, ['clear', '1', '+', '2']);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(await repoOf(raw).list('basicCalculator')).toEqual([]);
  });

  it('repeating an expression refreshes one entry instead of adding another', async () => {
    const raw = await makeDevice();
    const { user } = await open(raw);
    await type(user, [
      '2',
      '+',
      '2',
      'equals',
      'clear',
      '2',
      '+',
      '2',
      'equals',
    ]);
    await waitFor(async () =>
      expect((await repoOf(raw).list('basicCalculator')).length).toBe(1),
    );
  });

  it('restores an entry without saving it again or touching other state', async () => {
    const raw = await makeDevice();
    const { user } = await open(raw);
    await type(user, ['8', '−', '3', 'equals', 'clear', '7']);
    await waitFor(async () =>
      expect((await repoOf(raw).list('basicCalculator')).length).toBe(1),
    );
    const [before] = await repoOf(raw).list('basicCalculator');

    await openHistory(user);
    await user.press(
      within(rows()[0]).getByTestId('history-basicCalculator-entry-toggle'),
    );
    expect(expression()).toHaveTextContent('8 − 3');
    expect(result()).toHaveTextContent('5');
    // Restoring is not a new calculation.
    await new Promise(resolve => setTimeout(resolve, 20));
    const [after] = await repoOf(raw).list('basicCalculator');
    expect(after.calculatedAt).toBe(before.calculatedAt);
    // The calculator keeps working: a digit starts a new calculation.
    await type(user, ['4']);
    expect(expression()).toHaveTextContent('4');
  });

  it('deletes one entry and Clear All asks first', async () => {
    const raw = await makeDevice();
    const { user } = await open(raw);
    await type(user, [
      '1',
      '+',
      '1',
      'equals',
      'clear',
      '2',
      '+',
      '2',
      'equals',
    ]);
    await openHistory(user);
    await waitFor(() => expect(rows().length).toBe(2));

    await user.press(
      within(rows()[0]).getByTestId('history-basicCalculator-delete'),
    );
    await waitFor(() => expect(rows().length).toBe(1));

    await user.press(screen.getByTestId('history-basicCalculator-clear'));
    expect(screen.getByText(en['history.clearConfirm'])).toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: en['history.clearConfirmNo'] }),
    );
    expect(rows().length).toBe(1);
    await user.press(screen.getByTestId('history-basicCalculator-clear'));
    await user.press(
      screen.getByRole('button', { name: en['history.clearConfirmYes'] }),
    );
    await waitFor(() => expect(rows().length).toBe(0));
    expect(await repoOf(raw).list('basicCalculator')).toEqual([]);
  });

  it('has no pin controls, no times, and Clear All only in the header', async () => {
    const raw = await makeDevice();
    const { user } = await open(raw);
    await type(user, [
      '1',
      '+',
      '1',
      'equals',
      'clear',
      '2',
      '+',
      '2',
      'equals',
    ]);
    await openHistory(user);
    await waitFor(() => expect(rows().length).toBe(2));
    expect(screen.queryByTestId('history-basicCalculator-pin')).toBeNull();
    expect(screen.queryByLabelText(en['history.pinLabel'])).toBeNull();
    expect(screen.queryByText(/\d{4}-\d{2}-\d{2}/)).toBeNull();
    expect(screen.queryByText(/\d{2}:\d{2}/)).toBeNull();
    // One Clear All, a small button in the header; no separate row.
    expect(screen.getAllByLabelText(en['history.clearAll']).length).toBe(1);
    expect(screen.queryByText(en['history.clearAll'])).toBeNull();
    // Stored timestamps are kept in the data model.
    expect(
      (await repoOf(raw).list('basicCalculator'))[0].calculatedAt,
    ).toBeGreaterThan(0);
  });

  it('only the history list scrolls, not the calculator screen', async () => {
    const raw = await makeDevice();
    const { user } = await open(raw);
    await type(user, ['1', '+', '1', 'equals']);
    await openHistory(user);
    await waitFor(() => expect(rows().length).toBe(1));
    const scrollViews = JSON.stringify(screen.toJSON()).match(/RCTScrollView/g);
    expect(scrollViews?.length).toBe(1);
    expect(screen.getByTestId('history-scroll')).toBeOnTheScreen();
  });

  it('the header Clear All opens the confirmation and works from a collapsed section', async () => {
    const raw = await makeDevice();
    const { user } = await open(raw);
    await type(user, ['6', '÷', '3', 'equals']);
    await waitFor(async () =>
      expect((await repoOf(raw).list('basicCalculator')).length).toBe(1),
    );
    await user.press(screen.getByTestId('history-basicCalculator-clear'));
    expect(screen.getByText(en['history.clearConfirm'])).toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: en['history.clearConfirmYes'] }),
    );
    await waitFor(async () =>
      expect(await repoOf(raw).list('basicCalculator')).toEqual([]),
    );
  });

  it('is collapsed by default and shows its list above the display', async () => {
    const raw = await makeDevice();
    const { user } = await open(raw);
    expect(screen.queryByText(en['history.empty'])).toBeNull();
    const names = screen
      .getAllByRole('button')
      .map(b => b.props.accessibilityLabel ?? b.props.testID);
    expect(names[0]).toBe(en['history.title']);
    await openHistory(user);
    expect(screen.getByText(en['history.empty'])).toBeOnTheScreen();
  });

  it('is separate from every other calculator history', async () => {
    const raw = await makeDevice();
    const repo = repoOf(raw);
    await repo.record({
      calculatorType: 'simpleInterest',
      fingerprint: 'x',
      payload: {},
      result: {},
    });
    await repo.record({
      calculatorType: 'teraiLand',
      fingerprint: 'x',
      payload: {},
      result: {},
    });

    const { user } = await open(raw);
    await type(user, ['3', '+', '4', 'equals']);
    await waitFor(async () =>
      expect((await repo.list('basicCalculator')).length).toBe(1),
    );
    await openHistory(user);
    await user.press(screen.getByTestId('history-basicCalculator-clear'));
    await user.press(
      screen.getByRole('button', { name: en['history.clearConfirmYes'] }),
    );
    await waitFor(async () =>
      expect((await repo.list('basicCalculator')).length).toBe(0),
    );
    expect((await repo.list('simpleInterest')).length).toBe(1);
    expect((await repo.list('teraiLand')).length).toBe(1);
    expect((await repo.list('compoundInterest')).length).toBe(0);
    expect((await repo.list('hillLand')).length).toBe(0);
  });

  it('the other calculators never show Basic Calculator entries', async () => {
    const raw = await makeDevice();
    await repoOf(raw).record({
      calculatorType: 'basicCalculator',
      fingerprint: 'b',
      payload: { tokens: ['1', '+', '1'], result: '2' },
      result: { value: '2' },
    });
    for (const View of [SimpleInterestView, TeraiLandView]) {
      const { user, view } = await open(raw, View);
      await user.press(
        screen.getByRole('button', { name: en['history.title'] }),
      );
      expect(screen.getByText(en['history.empty'])).toBeOnTheScreen();
      expect(screen.queryByText(/1\s*\+\s*1/)).toBeNull();
      await view.unmount();
    }
  });

  it('shows the history in Nepali', async () => {
    const raw = await makeDevice();
    const { user, store } = await open(raw);
    await act(async () => {
      await store.dispatch(setLanguage('np'));
    });
    await user.press(screen.getByRole('button', { name: np['history.title'] }));
    expect(screen.getByText(np['history.empty'])).toBeOnTheScreen();
  });

  it('Age calculators still have no history', async () => {
    const raw = await makeDevice();
    await open(raw, AdAgeView);
    expect(screen.queryByText(en['history.title'])).toBeNull();
  });
});
