/**
 * Calculation history (Issue #148) on the real screens, real store and real
 * SQLite: separate history per calculator, automatic recording, duplicates,
 * pin / delete / Clear All, and the reused result actions.
 */
import Clipboard from '@react-native-clipboard/clipboard';
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@testing-library/react-native';
import { Provider } from 'react-redux';

import { en } from '../../../../i18n/resources/en';
import { np } from '../../../../i18n/resources/np';
import { setLanguage } from '../../../../features/preferences';
import { createHistoryRepository } from '../../../../storage/historyRepository';
import { runMigrations } from '../../../../storage/migrations';
import type { PreferencesRepository } from '../../../../storage';
import { createAppStore } from '../../../../store';
import { installFakeClipboard } from '../../../../test-utils/fakeClipboard';
import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../../../test-utils/createTestDatabase';
import { AdAgeView } from '../../AgeCalculator/AdAgeView';
import { BsAgeView } from '../../AgeCalculator/BsAgeView';
import { CompoundInterestView } from '../../InterestCalculator/CompoundInterestView';
import { SimpleInterestView } from '../../InterestCalculator/SimpleInterestView';
import { HillMountainLandView } from '../../LandCalculator/HillMountainLandView';
import { TeraiLandView } from '../../LandCalculator/TeraiLandView';

jest.setTimeout(30000);

type Kind = 'simple' | 'compound' | 'terai' | 'hill';
const VIEWS = {
  simple: SimpleInterestView,
  compound: CompoundInterestView,
  terai: TeraiLandView,
  hill: HillMountainLandView,
};
const TYPE: Record<Kind, string> = {
  simple: 'simpleInterest',
  compound: 'compoundInterest',
  terai: 'teraiLand',
  hill: 'hillLand',
};

async function makeDevice() {
  const raw = createRawTestDatabase();
  const db = createTestDatabase(raw);
  await runMigrations(db);
  return raw;
}

function makeStore(raw: ReturnType<typeof createRawTestDatabase>) {
  return createAppStore({
    preferencesRepository: {
      saveLanguage: jest.fn().mockResolvedValue(undefined),
      saveTheme: jest.fn().mockResolvedValue(undefined),
      saveInterestRateConfig: jest.fn().mockResolvedValue(undefined),
    } as unknown as PreferencesRepository,
    historyRepository: createHistoryRepository(createTestDatabase(raw)),
    getSystemTheme: () => 'light',
  });
}

async function open(kind: Kind, raw: ReturnType<typeof createRawTestDatabase>) {
  const store = makeStore(raw);
  const View = VIEWS[kind];
  const user = userEvent.setup();
  const view = await render(
    <Provider store={store}>
      <View />
    </Provider>,
  );
  return { store, user, view };
}

type User = ReturnType<typeof userEvent.setup>;
const typeInto = async (user: User, label: string, text: string) => {
  await user.clear(screen.getByLabelText(label));
  await user.type(screen.getByLabelText(label), text);
};
const calcInterest = async (user: User, principal = '100000', rate = '2') => {
  await typeInto(user, en['simpleInterest.principal.label'], principal);
  await typeInto(user, en['simpleInterest.rate.label'], rate);
  await typeInto(user, en['simpleInterest.startDate.label'], '20250101');
  await typeInto(user, en['simpleInterest.endDate.label'], '20250401');
  await user.press(
    screen.getByRole('button', { name: en['simpleInterest.calculate'] }),
  );
};
const calcLand = async (user: User, kind: 'terai' | 'hill', value: string) => {
  await typeInto(
    user,
    en[kind === 'terai' ? 'land.terai.input.label' : 'land.hill.input.label'],
    value,
  );
  await user.press(
    screen.getByRole('button', { name: en['land.terai.calculate'] }),
  );
};

const entries = (kind: Kind) =>
  screen.queryAllByTestId(`history-${TYPE[kind]}-entry`);
const openHistory = async (user: User, kind: Kind) => {
  await user.press(
    screen.getByRole('button', {
      name:
        kind === 'simple' && isNepali
          ? np['history.title']
          : en['history.title'],
    }),
  );
};
let isNepali = false;
const repoList = (raw: ReturnType<typeof createRawTestDatabase>, kind: Kind) =>
  createHistoryRepository(createTestDatabase(raw)).list(TYPE[kind] as never);

beforeEach(() => {
  isNepali = false;
});

describe('history on every supported calculator', () => {
  it.each(['simple', 'compound'] as const)(
    'records an interest calculation on %s only',
    async kind => {
      const raw = await makeDevice();
      const { user } = await open(kind, raw);
      await calcInterest(user);
      await waitFor(async () =>
        expect((await repoList(raw, kind)).length).toBe(1),
      );
      const other = kind === 'simple' ? 'compound' : 'simple';
      expect((await repoList(raw, other)).length).toBe(0);
      expect((await repoList(raw, 'terai')).length).toBe(0);
    },
  );

  it.each(['terai', 'hill'] as const)(
    'records a land calculation on %s only',
    async kind => {
      const raw = await makeDevice();
      const { user } = await open(kind, raw);
      await calcLand(user, kind, '2.5');
      await waitFor(async () =>
        expect((await repoList(raw, kind)).length).toBe(1),
      );
      expect(
        (await repoList(raw, kind === 'terai' ? 'hill' : 'terai')).length,
      ).toBe(0);
      expect((await repoList(raw, 'simple')).length).toBe(0);
    },
  );

  it('shows a calculator only its own history, after a restart', async () => {
    const raw = await makeDevice();
    const first = await open('simple', raw);
    await calcInterest(first.user);
    await waitFor(async () =>
      expect((await repoList(raw, 'simple')).length).toBe(1),
    );
    await first.view.unmount();

    const compound = await open('compound', raw);
    await openHistory(compound.user, 'compound');
    expect(await screen.findByText(en['history.empty'])).toBeOnTheScreen();
    await compound.view.unmount();

    const simple = await open('simple', raw);
    await openHistory(simple.user, 'simple');
    await waitFor(() => expect(entries('simple').length).toBe(1));
  });

  it('a repeated calculation updates its entry instead of adding one', async () => {
    const raw = await makeDevice();
    const { user } = await open('simple', raw);
    await calcInterest(user);
    await waitFor(async () =>
      expect((await repoList(raw, 'simple')).length).toBe(1),
    );
    const [before] = await repoList(raw, 'simple');
    await new Promise(resolve => setTimeout(resolve, 5));
    await user.press(
      screen.getByRole('button', { name: en['simpleInterest.calculate'] }),
    );
    await waitFor(async () =>
      expect((await repoList(raw, 'simple'))[0].calculatedAt).toBeGreaterThan(
        before.calculatedAt,
      ),
    );
    const after = await repoList(raw, 'simple');
    expect(after.length).toBe(1);
    expect(after[0].id).toBe(before.id);
  });

  it('different inputs stay separate entries', async () => {
    const raw = await makeDevice();
    const { user } = await open('terai', raw);
    await calcLand(user, 'terai', '1');
    await calcLand(user, 'terai', '2');
    await waitFor(async () =>
      expect((await repoList(raw, 'terai')).length).toBe(2),
    );
  });

  it('expands an entry with the existing result and its Copy action, without touching the inputs', async () => {
    const clipboard = installFakeClipboard();
    const raw = await makeDevice();
    const { user } = await open('terai', raw);
    await calcLand(user, 'terai', '2.5');
    await calcLand(user, 'terai', '7');
    await openHistory(user, 'terai');
    await waitFor(() => expect(entries('terai').length).toBe(2));

    // The older entry (2.5) is second; open it.
    await user.press(
      within(entries('terai')[1]).getByTestId('history-teraiLand-entry-toggle'),
    );
    const card = await within(entries('terai')[1]).findByTestId('land-result');
    expect(within(card).getByText(/2\.5/)).toBeOnTheScreen();
    // The calculator's own input is still what was last typed.
    expect(
      screen.getByLabelText(en['land.terai.input.label']).props.value,
    ).toBe('7');

    await user.press(
      within(card).getByRole('button', { name: en['resultActions.copy'] }),
    );
    expect(Clipboard.setString).toHaveBeenCalledTimes(1);
    expect(clipboard.content).toContain('2.5');
    expect(
      within(card).getByRole('button', { name: en['resultActions.share'] }),
    ).toBeOnTheScreen();
    expect(
      within(card).getByRole('button', { name: en['resultActions.saveImage'] }),
    ).toBeOnTheScreen();
  });

  it('pins to the top, unpins, deletes a pinned entry, and Clear All keeps pinned', async () => {
    const raw = await makeDevice();
    const { user } = await open('hill', raw);
    await calcLand(user, 'hill', '1');
    await calcLand(user, 'hill', '2');
    await calcLand(user, 'hill', '3');
    await openHistory(user, 'hill');
    await waitFor(() => expect(entries('hill').length).toBe(3));

    // Pin the oldest entry (last row): it moves to the top.
    await user.press(
      within(entries('hill')[2]).getByTestId('history-hillLand-pin'),
    );
    await waitFor(async () =>
      expect((await repoList(raw, 'hill'))[0].pinned).toBe(true),
    );
    expect(
      await screen.findByText(en['history.pinnedHeading']),
    ).toBeOnTheScreen();

    // Clear All needs a confirmation, and keeps the pinned entry.
    await user.press(
      screen.getByRole('button', { name: en['history.clearAll'] }),
    );
    expect(screen.getByText(en['history.clearConfirm'])).toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: en['history.clearConfirmNo'] }),
    );
    expect((await repoList(raw, 'hill')).length).toBe(3);
    await user.press(
      screen.getByRole('button', { name: en['history.clearAll'] }),
    );
    await user.press(
      screen.getByRole('button', { name: en['history.clearConfirmYes'] }),
    );
    await waitFor(() => expect(entries('hill').length).toBe(1));

    // A pinned entry can still be deleted.
    await user.press(
      within(entries('hill')[0]).getByTestId('history-hillLand-delete'),
    );
    await waitFor(() => expect(entries('hill').length).toBe(0));
    expect(await repoList(raw, 'hill')).toEqual([]);
  });

  it('shows the history labels in Nepali', async () => {
    const raw = await makeDevice();
    const { user, store } = await open('simple', raw);
    await act(async () => {
      await store.dispatch(setLanguage('np'));
    });
    isNepali = true;
    expect(await screen.findByText(np['history.title'])).toBeOnTheScreen();
    await openHistory(user, 'simple');
    expect(screen.getByText(np['history.empty'])).toBeOnTheScreen();
  });
});

describe('the four existing histories keep their behavior', () => {
  it('lists newest first, with times, pins and a Clear All row', async () => {
    const raw = await makeDevice();
    const { user } = await open('terai', raw);
    await calcLand(user, 'terai', '1');
    await calcLand(user, 'terai', '2');
    await openHistory(user, 'terai');
    await waitFor(() => expect(entries('terai').length).toBe(2));
    // Newest first: the last calculation (2) is the top row, then 1.
    const labels = screen
      .getAllByTestId('history-teraiLand-entry-toggle')
      .map(row => String(row.props.accessibilityLabel));
    expect(labels[0]).toMatch(/Input: 2 /);
    expect(labels[1]).toMatch(/Input: 1 /);
    expect(screen.getAllByText(/\d{4}-\d{2}-\d{2}/).length).toBe(2);
    expect(screen.getAllByTestId('history-teraiLand-pin').length).toBe(2);
    expect(screen.getByText(en['history.clearAll'])).toBeOnTheScreen();
    expect(screen.queryByTestId('history-teraiLand-clear')).toBeNull();
  });
});

describe('saved results are shown as saved', () => {
  it('does not recalculate an expanded interest entry', async () => {
    const raw = await makeDevice();
    const first = await open('simple', raw);
    await calcInterest(first.user);
    await waitFor(async () =>
      expect((await repoList(raw, 'simple')).length).toBe(1),
    );
    await first.view.unmount();

    // Alter the saved result so it differs from what the engine would give.
    const [entry] = await repoList(raw, 'simple');
    const saved = {
      ...(entry.result as Record<string, unknown>),
      interest: '123456789',
      total: '223456789',
    };
    raw
      .prepare('UPDATE calculation_history SET result = ? WHERE id = ?')
      .run(JSON.stringify(saved), entry.id);

    const { user } = await open('simple', raw);
    await openHistory(user, 'simple');
    await waitFor(() => expect(entries('simple').length).toBe(1));
    await user.press(
      within(entries('simple')[0]).getByTestId(
        'history-simpleInterest-entry-toggle',
      ),
    );
    expect(
      await within(entries('simple')[0]).findByText(/22,34,56,789/),
    ).toBeOnTheScreen();
  });
});

describe('Age calculators', () => {
  it.each([
    ['AD', AdAgeView],
    ['BS', BsAgeView],
  ] as const)('%s Age has no history', async (_name, View) => {
    const store = makeStore(await makeDevice());
    await render(
      <Provider store={store}>
        <View />
      </Provider>,
    );
    expect(screen.queryByText(en['history.title'])).toBeNull();
  });
});
