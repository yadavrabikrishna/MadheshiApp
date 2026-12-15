/**
 * Issue #156: the responsive (1 / 2 / 3 cards) looping carousel behind Home's
 * Featured News. Fake timers drive the auto-advance; scroll events are fired by
 * hand (there is no real scrolling in the test renderer).
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as ReactNative from 'react-native';
import { Provider } from 'react-redux';

import type { PreferencesRepository } from '../../../storage';
import { createAppStore } from '../../../store';
import {
  CAROUSEL_ADVANCE_MS,
  CAROUSEL_GAP,
  ResponsiveCarousel,
  cardsForWidth,
} from '../ResponsiveCarousel';

let mockWindowWidth = 400;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({
    width: mockWindowWidth,
    height: 800,
    scale: 1,
    fontScale: 1,
  }),
}));

const { AppState, AccessibilityInfo, StyleSheet } = ReactNative;
const WIDTH = 300;
const HIDDEN = { includeHiddenElements: true };
const ID = 'rc';

const makeStore = () =>
  createAppStore({
    preferencesRepository: {
      saveLanguage: jest.fn().mockResolvedValue(undefined),
      saveTheme: jest.fn().mockResolvedValue(undefined),
      saveInterestRateConfig: jest.fn().mockResolvedValue(undefined),
    } as unknown as PreferencesRepository,
    getSystemTheme: () => 'light',
  });

const items = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1, label: `Item ${i + 1}` }));

function setWindow(width: number) {
  mockWindowWidth = width;
}

async function show(count: number, windowWidth = 400) {
  setWindow(windowWidth);
  const view = await render(
    <Provider store={makeStore()}>
      <ResponsiveCarousel
        id={ID}
        items={items(count)}
        keyOf={item => item.id}
        renderItem={item => <Text>{item.label}</Text>}
      />
    </Provider>,
  );
  const container = screen.queryByTestId(ID);
  if (container) {
    await fireEvent(container, 'layout', {
      nativeEvent: { layout: { width: WIDTH, height: 100, x: 0, y: 0 } },
    });
  }
  return view;
}

const slotWidth = (visible: number) => (WIDTH + CAROUSEL_GAP) / visible;
const activeDot = (count: number) =>
  Array.from({ length: count }, (_, i) => i).findIndex(i =>
    JSON.stringify(
      screen.getByTestId(`${ID}-dot-${i}`, HIDDEN).props.style,
    ).includes('"width":16'),
  );
const endAt = (raw: number, visible: number) =>
  fireEvent(screen.getByTestId(`${ID}-scroll`), 'momentumScrollEnd', {
    nativeEvent: { contentOffset: { x: raw * slotWidth(visible), y: 0 } },
  });
const tick = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const advanceOnce = () => tick(CAROUSEL_ADVANCE_MS + 500);

beforeEach(() => {
  jest.useFakeTimers();
  // The jest setup's AccessibilityInfo is a plain mock that restoreAllMocks does
  // not reset, so a test that turned reduce motion on must not leak into the next.
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(false);
});
afterEach(() => {
  // Restore the timer spies before the real timers, or a fake stays installed.
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('cardsForWidth', () => {
  it('shows 1 card on phones, 2 on tablets and 3 on wide screens', () => {
    expect(cardsForWidth(320)).toBe(1);
    expect(cardsForWidth(599)).toBe(1);
    expect(cardsForWidth(600)).toBe(2);
    expect(cardsForWidth(899)).toBe(2);
    expect(cardsForWidth(900)).toBe(3);
    expect(cardsForWidth(1280)).toBe(3);
  });
});

describe('responsive sizing', () => {
  it.each([
    [400, 1],
    [700, 2],
    [1000, 3],
  ])(
    'at a %i px window every slot is 1/%i of the carousel',
    async (win, visible) => {
      await show(4, win);
      const slot = screen.getByTestId(`${ID}-slot-1`);
      expect(StyleSheet.flatten(slot.props.style).width).toBeCloseTo(
        slotWidth(visible),
      );
      // `visible` slots plus their gaps fill the container exactly.
      expect(
        StyleSheet.flatten(slot.props.style).width * visible - CAROUSEL_GAP,
      ).toBeCloseTo(WIDTH);
    },
  );

  it('sizes from the window before the width is measured', async () => {
    setWindow(400);
    await render(
      <Provider store={makeStore()}>
        <ResponsiveCarousel
          id={ID}
          items={items(3)}
          keyOf={item => item.id}
          renderItem={item => <Text>{item.label}</Text>}
        />
      </Provider>,
    );
    const slot = screen.getByTestId(`${ID}-slot-1`);
    expect(StyleSheet.flatten(slot.props.style).width).toBe(
      400 - 32 + CAROUSEL_GAP,
    );
  });

  it.each([
    [400, 1],
    [700, 2],
    [1000, 3],
  ])(
    'at %i px adds %i clones at each end, hidden from accessibility',
    async (win, visible) => {
      await show(4, win);
      expect(
        screen.getAllByTestId(new RegExp(`^${ID}-clone-`), HIDDEN),
      ).toHaveLength(visible * 2);
      const clone = screen.getAllByTestId(
        new RegExp(`^${ID}-clone-`),
        HIDDEN,
      )[0];
      expect(clone.props.accessibilityElementsHidden).toBe(true);
      expect(clone.props.importantForAccessibility).toBe('no-hide-descendants');
      // The real cards are not hidden.
      expect(screen.getAllByTestId(new RegExp(`^${ID}-slot-`))).toHaveLength(4);
    },
  );
});

describe('small result sets', () => {
  it('renders nothing for no items', async () => {
    await show(0);
    expect(screen.queryByTestId(ID)).toBeNull();
  });

  it.each([
    [1, 400],
    [2, 700],
    [3, 1000],
    [1, 1000],
  ])(
    'shows %i item(s) at %i px as a static row: no clones, dots or timer',
    async (count, win) => {
      const setIntervalSpy = jest.spyOn(global, 'setInterval');
      await show(count, win);
      expect(
        screen.queryAllByTestId(new RegExp(`^${ID}-clone-`), HIDDEN),
      ).toHaveLength(0);
      expect(screen.queryByTestId(`${ID}-dots`, HIDDEN)).toBeNull();
      expect(screen.getByTestId(`${ID}-scroll`).props.scrollEnabled).toBe(
        false,
      );
      await tick(CAROUSEL_ADVANCE_MS * 3);
      expect(setIntervalSpy).not.toHaveBeenCalled();
    },
  );

  it('loops as soon as there are more items than cards in view', async () => {
    await show(2, 400);
    expect(screen.getByTestId(`${ID}-scroll`).props.scrollEnabled).toBe(true);
    expect(
      screen.getAllByTestId(new RegExp(`^${ID}-clone-`), HIDDEN),
    ).toHaveLength(2);
  });
});

describe('auto-advance and manual swiping', () => {
  it('moves one card every 5 seconds without skipping or repeating, and loops', async () => {
    await show(4, 400);
    const seen = [activeDot(4)];
    for (let i = 0; i < 5; i += 1) {
      await advanceOnce();
      seen.push(activeDot(4));
    }
    expect(seen).toEqual([0, 1, 2, 3, 0, 1]);
  });

  it('does not advance before the interval has passed', async () => {
    await show(4, 400);
    await tick(CAROUSEL_ADVANCE_MS - 100);
    expect(activeDot(4)).toBe(0);
  });

  it('keeps looping with 2 and 3 cards in view', async () => {
    await show(4, 1000);
    const seen = [activeDot(4)];
    for (let i = 0; i < 5; i += 1) {
      await advanceOnce();
      seen.push(activeDot(4));
    }
    expect(seen).toEqual([0, 1, 2, 3, 0, 1]);
  });

  it('settles a manual swipe onto the right card, hopping out of the clone area', async () => {
    await show(4, 700); // visible 2: raw = 2 + index
    await endAt(3, 2);
    expect(activeDot(4)).toBe(1);
    // Swiped past the last real card into the trailing clones: wraps to the start.
    await endAt(6, 2);
    expect(activeDot(4)).toBe(0);
    // Swiped back into the leading clones: wraps to the end.
    await endAt(1, 2);
    expect(activeDot(4)).toBe(3);
  });

  it('pauses while the user drags and resumes after, from where they left it', async () => {
    await show(4, 400);
    const scroll = screen.getByTestId(`${ID}-scroll`);
    await tick(CAROUSEL_ADVANCE_MS - 1000);
    await fireEvent(scroll, 'scrollBeginDrag');
    await tick(CAROUSEL_ADVANCE_MS * 3);
    expect(activeDot(4)).toBe(0);
    await fireEvent(scroll, 'scrollEndDrag');
    await endAt(2, 1); // the user landed on item 2
    expect(activeDot(4)).toBe(1);
    await advanceOnce();
    expect(activeDot(4)).toBe(2);
  });

  it('pauses while the app is in the background and resumes in the foreground', async () => {
    let handler: (state: string) => void = () => {};
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, h) => {
      handler = h as (state: string) => void;
      return { remove };
    });
    await show(4, 400);
    await act(async () => handler('background'));
    await tick(CAROUSEL_ADVANCE_MS * 3);
    expect(activeDot(4)).toBe(0);
    await act(async () => handler('active'));
    await advanceOnce();
    expect(activeDot(4)).toBe(1);
  });

  it('does not move by itself in reduce-motion mode, but can still be swiped', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    await show(4, 400);
    await tick(CAROUSEL_ADVANCE_MS * 3);
    expect(activeDot(4)).toBe(0);
    await endAt(3, 1);
    expect(activeDot(4)).toBe(2);
  });

  it('follows the reduce-motion setting when it changes', async () => {
    let listener: (enabled: boolean) => void = () => {};
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockImplementation((_t, h) => {
        listener = h as (enabled: boolean) => void;
        return { remove: jest.fn() } as unknown as ReturnType<
          typeof AccessibilityInfo.addEventListener
        >;
      });
    await show(4, 400);
    await act(async () => listener(true));
    await tick(CAROUSEL_ADVANCE_MS * 3);
    expect(activeDot(4)).toBe(0);
    await act(async () => listener(false));
    await advanceOnce();
    expect(activeDot(4)).toBe(1);
  });
});

describe('cleanup', () => {
  it('clears the timers and removes every subscription on unmount', async () => {
    const removeAppState = jest.fn();
    const removeMotion = jest.fn();
    jest
      .spyOn(AppState, 'addEventListener')
      .mockReturnValue({ remove: removeAppState } as unknown as ReturnType<
        typeof AppState.addEventListener
      >);
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockReturnValue({ remove: removeMotion } as unknown as ReturnType<
        typeof AccessibilityInfo.addEventListener
      >);
    const setIntervalSpy = jest.spyOn(global, 'setInterval');
    const setTimeoutSpy = jest.spyOn(global, 'setTimeout');
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
    const view = await show(4, 400);
    await tick(CAROUSEL_ADVANCE_MS + 10); // a slide is in flight: a settle timer exists
    const intervals = setIntervalSpy.mock.results.map(r => r.value);
    const lastSettle = setTimeoutSpy.mock.results.at(-1)?.value;
    expect(intervals.length).toBeGreaterThan(0);

    await view.unmount();
    intervals.forEach(id =>
      expect(clearIntervalSpy.mock.calls.map(c => c[0])).toContain(id),
    );
    expect(clearTimeoutSpy.mock.calls.map(c => c[0])).toContain(lastSettle);
    expect(removeAppState).toHaveBeenCalled();
    expect(removeMotion).toHaveBeenCalled();
    await tick(CAROUSEL_ADVANCE_MS * 3);
    expect(screen.queryByTestId(ID)).toBeNull();
  });
});
