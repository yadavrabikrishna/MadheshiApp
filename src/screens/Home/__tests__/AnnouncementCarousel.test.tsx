/**
 * Issue #154: the Home announcement carousel. Fake timers drive the
 * auto-advance; scroll events are fired by hand (there is no real scrolling in
 * the test renderer).
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AppState } from 'react-native';
import { Provider } from 'react-redux';

import {
  LOCAL_ANNOUNCEMENTS,
  type Announcement,
  type AnnouncementProvider,
} from '../../../features/announcements';
import { setLanguage } from '../../../features/preferences';
import { np } from '../../../i18n/resources/np';
import { en } from '../../../i18n/resources/en';
import type { PreferencesRepository } from '../../../storage';
import { createAppStore } from '../../../store';
import { AnnouncementCarousel, AUTO_ADVANCE_MS } from '../AnnouncementCarousel';
import { HomeAnnouncements } from '../HomeAnnouncements';

const WIDTH = 300;
const HIDDEN = { includeHiddenElements: true };
const ITEMS = LOCAL_ANNOUNCEMENTS as Announcement[];

function makeStore() {
  return createAppStore({
    preferencesRepository: {
      saveLanguage: jest.fn().mockResolvedValue(undefined),
      saveTheme: jest.fn().mockResolvedValue(undefined),
      saveInterestRateConfig: jest.fn().mockResolvedValue(undefined),
    } as unknown as PreferencesRepository,
    getSystemTheme: () => 'light',
  });
}

async function show(
  items: Announcement[],
  store = makeStore(),
  extra?: ReactElement,
) {
  const view = await render(
    <Provider store={store}>
      {extra ?? <AnnouncementCarousel items={items} />}
    </Provider>,
  );
  if (items.length > 0 || extra) {
    const container = screen.queryByTestId('announcement-carousel');
    if (container) {
      await fireEvent(container, 'layout', {
        nativeEvent: { layout: { width: WIDTH, height: 100, x: 0, y: 0 } },
      });
    }
  }
  return { view, store };
}

const activeDot = () =>
  ITEMS.findIndex((_, i) => {
    const style = screen.getByTestId(`announcement-dot-${i}`, HIDDEN).props
      .style;
    return JSON.stringify(style).includes('"width":16');
  });

const endAt = (page: number) =>
  fireEvent(screen.getByTestId('announcement-scroll'), 'momentumScrollEnd', {
    nativeEvent: { contentOffset: { x: page * WIDTH, y: 0 } },
  });

const tick = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
/** One auto-advance: the interval plus the settle delay after the slide. */
const advanceOnce = () => tick(AUTO_ADVANCE_MS + 500);

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('rendering', () => {
  it('renders all seven announcements as text and icon cards, offline', async () => {
    await show(ITEMS);
    ITEMS.forEach(item =>
      expect(
        screen.getByTestId(`announcement-card-${item.id}`),
      ).toBeOnTheScreen(),
    );
    expect(screen.getByText('BS ↔ AD Date Converter')).toBeOnTheScreen();
    expect(screen.getByText('Group Saving')).toBeOnTheScreen();
    expect(
      screen.getAllByText(en['home.announcements.planned']).length,
    ).toBeGreaterThan(0);
    // No images anywhere in the carousel.
    expect(JSON.stringify(screen.toJSON())).not.toMatch(
      /RCTImageView|"source"/,
    );
  });

  it('adds only two clone pages for looping, hidden from accessibility', async () => {
    await show(ITEMS);
    expect(screen.getAllByTestId(/^announcement-clone-/, HIDDEN).length).toBe(
      2,
    );
    expect(
      screen.getByTestId('announcement-clone-group-saving', HIDDEN),
    ).toBeOnTheScreen();
    expect(
      screen.getByTestId('announcement-clone-bs-ad-converter', HIDDEN),
    ).toBeOnTheScreen();
    const hidden = screen.getByTestId(
      'announcement-clone-group-saving',
      HIDDEN,
    ).parent;
    expect(hidden?.props.accessibilityElementsHidden).toBe(true);
  });

  it('exposes a readable label and position on each card', async () => {
    await show(ITEMS);
    const card = screen.getByTestId('announcement-card-unit-converter');
    expect(card.props.accessibilityLabel).toBe(
      `${en['announcements.unitConverter.title']}. ${en['announcements.unitConverter.description']}. ${en['home.announcements.planned']}`,
    );
    expect(card.props.accessibilityHint).toBe('Announcement 2 of 7');
  });

  it('shows the Nepali text when the app is in Nepali', async () => {
    const store = makeStore();
    await act(async () => {
      await store.dispatch(setLanguage('np'));
    });
    await show(ITEMS, store);
    expect(
      screen.getByText(np['announcements.loanManager.title']),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText(en['announcements.loanManager.title']),
    ).toBeNull();
  });
});

describe('text stays inside the card', () => {
  const flat = (node: { props: { style?: unknown } }) =>
    Object.assign({}, ...[node.props.style].flat(3).filter(Boolean));

  it('sizes every page to the carousel width once measured', async () => {
    await show(ITEMS);
    const card = screen.getByTestId('announcement-card-unit-converter');
    expect(flat(card.parent as never).width).toBe(WIDTH);
  });

  it('lets text wrap: no line limits, shrinkable text column, clipped card', async () => {
    await show(ITEMS);
    const card = screen.getByTestId('announcement-card-unit-converter');
    const title = screen.getByText(en['announcements.unitConverter.title']);
    const description = screen.getByText(
      en['announcements.unitConverter.description'],
    );
    [title, description].forEach(text => {
      expect(text.props.numberOfLines).toBeUndefined();
      expect(flat(text).flexShrink).toBe(1);
    });
    expect(flat(title.parent as never).minWidth).toBe(0);
    expect(flat(card).overflow).toBe('hidden');
    expect(flat(card).minHeight).toBeGreaterThanOrEqual(116);
  });

  it('keeps the original font sizes', async () => {
    await show(ITEMS);
    expect(
      flat(screen.getByText(en['announcements.unitConverter.title'])).fontSize,
    ).toBe(16);
    expect(
      flat(screen.getByText(en['announcements.unitConverter.description']))
        .fontSize,
    ).toBe(13);
  });
});

describe('empty and single item', () => {
  it('renders nothing for an empty list', async () => {
    await show([]);
    expect(screen.queryByTestId('announcement-carousel')).toBeNull();
  });

  it('shows a single item plainly: no clones, no dots, no timer', async () => {
    const setSpy = jest.spyOn(global, 'setInterval');
    await show([ITEMS[0]]);
    expect(
      screen.getByTestId('announcement-card-bs-ad-converter'),
    ).toBeOnTheScreen();
    expect(screen.queryAllByTestId(/^announcement-clone-/, HIDDEN).length).toBe(
      0,
    );
    expect(screen.queryByTestId('announcement-dots', HIDDEN)).toBeNull();
    expect(screen.getByTestId('announcement-scroll').props.scrollEnabled).toBe(
      false,
    );
    await tick(AUTO_ADVANCE_MS * 3);
    expect(
      setSpy.mock.calls.filter(([, ms]) => ms === AUTO_ADVANCE_MS),
    ).toEqual([]);
  });
});

describe('auto-advance and looping', () => {
  it('advances by itself and loops back to the first after the last', async () => {
    await show(ITEMS);
    expect(activeDot()).toBe(0);
    await advanceOnce();
    expect(activeDot()).toBe(1);
    for (let i = 0; i < 5; i += 1) {
      await advanceOnce();
    }
    expect(activeDot()).toBe(6);
    await advanceOnce();
    expect(activeDot()).toBe(0);
    await advanceOnce();
    expect(activeDot()).toBe(1);
  });

  it('follows a manual swipe, including over the loop edges', async () => {
    await show(ITEMS);
    await endAt(3);
    expect(activeDot()).toBe(2);
    await endAt(0); // the clone of the last item
    expect(activeDot()).toBe(6);
    await endAt(8); // the clone of the first item
    expect(activeDot()).toBe(0);
  });

  it('pauses while the user is dragging and resumes after', async () => {
    await show(ITEMS);
    await fireEvent(
      screen.getByTestId('announcement-scroll'),
      'scrollBeginDrag',
    );
    await tick(AUTO_ADVANCE_MS * 4);
    expect(activeDot()).toBe(0);
    await endAt(1);
    expect(activeDot()).toBe(0);
    await advanceOnce();
    expect(activeDot()).toBe(1);
  });

  it('pauses in the background and resumes in the foreground', async () => {
    let handler: (state: string) => void = () => undefined;
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, h) => {
      handler = h as (state: string) => void;
      return { remove };
    });
    await show(ITEMS);
    await act(async () => handler('background'));
    await tick(AUTO_ADVANCE_MS * 3);
    expect(activeDot()).toBe(0);
    await act(async () => handler('active'));
    await advanceOnce();
    expect(activeDot()).toBe(1);
  });
});

describe('cleanup', () => {
  it('clears the interval, the settle timer and the app-state subscription on unmount', async () => {
    const remove = jest.fn();
    jest
      .spyOn(AppState, 'addEventListener')
      .mockReturnValue({ remove } as unknown as ReturnType<
        typeof AppState.addEventListener
      >);
    const setIntervalSpy = jest.spyOn(global, 'setInterval');
    const setTimeoutSpy = jest.spyOn(global, 'setTimeout');
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');

    const { view } = await show(ITEMS);
    await tick(AUTO_ADVANCE_MS + 10); // a slide is in flight: settle timer pending
    const intervals = setIntervalSpy.mock.results
      .filter((_, i) => setIntervalSpy.mock.calls[i][1] === AUTO_ADVANCE_MS)
      .map(r => r.value);
    const settleTimers = setTimeoutSpy.mock.results
      .filter((_, i) => setTimeoutSpy.mock.calls[i][1] === 450)
      .map(r => r.value);
    expect(intervals.length).toBeGreaterThan(0);
    expect(settleTimers.length).toBeGreaterThan(0);

    await view.unmount();
    const clearedIntervals = clearIntervalSpy.mock.calls.map(c => c[0]);
    const clearedTimeouts = clearTimeoutSpy.mock.calls.map(c => c[0]);
    intervals.forEach(id => expect(clearedIntervals).toContain(id));
    expect(clearedTimeouts).toContain(settleTimers[settleTimers.length - 1]);
    expect(remove).toHaveBeenCalled();

    // Nothing moves after unmount.
    await tick(AUTO_ADVANCE_MS * 3);
    expect(screen.queryByTestId('announcement-carousel')).toBeNull();
  });
});

describe('HomeAnnouncements', () => {
  it('shows the heading and all cards from the local provider', async () => {
    await show([], makeStore(), <HomeAnnouncements />);
    expect(
      await screen.findByRole('header', {
        name: en['home.announcements.title'],
      }),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^announcement-card-/).length).toBe(7);
  });

  it('shows nothing, and no heading, when the provider has no items or fails', async () => {
    const empty: AnnouncementProvider = { getAnnouncements: async () => [] };
    const broken: AnnouncementProvider = {
      getAnnouncements: () => Promise.reject(new Error('offline')),
    };
    for (const provider of [empty, broken]) {
      const { view } = await show(
        [],
        makeStore(),
        <HomeAnnouncements provider={provider} />,
      );
      await act(async () => undefined);
      expect(screen.queryByText(en['home.announcements.title'])).toBeNull();
      await view.unmount();
    }
  });
});
