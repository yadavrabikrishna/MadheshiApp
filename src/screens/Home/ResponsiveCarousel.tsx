import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ScrollView,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { useThemedStyles, type AppTheme } from '../../theme';
import { useAppForeground, useReduceMotion } from './carouselHooks';

/** How long each step stays before the carousel advances by one card. */
export const CAROUSEL_ADVANCE_MS = 5000;
/** How long a programmatic slide is given before the position is settled. */
const SLIDE_SETTLE_MS = 450;
/** Space between two cards. */
export const CAROUSEL_GAP = 12;
/** Window widths from which 2 / 3 cards are visible (below TABLET: 1). */
export const TABLET_MIN_WIDTH = 600;
export const WIDE_MIN_WIDTH = 900;

/** Cards visible at once for a window width: 1 phone, 2 tablet, 3 wide. */
export function cardsForWidth(windowWidth: number): 1 | 2 | 3 {
  if (windowWidth >= WIDE_MIN_WIDTH) {
    return 3;
  }
  return windowWidth >= TABLET_MIN_WIDTH ? 2 : 1;
}

interface ResponsiveCarouselProps<T> {
  items: readonly T[];
  keyOf: (item: T) => string | number;
  renderItem: (item: T) => ReactNode;
  /** Prefix of the test IDs: `<id>`, `<id>-scroll`, `<id>-slot-<key>`, `<id>-clone-<key>`, `<id>-dot-<i>`. */
  id: string;
  /** Overridable for tests; the default is {@link CAROUSEL_ADVANCE_MS}. */
  intervalMs?: number;
}

/**
 * A horizontal carousel showing 1 / 2 / 3 cards at once (by window width),
 * swipeable by hand and advancing one card at a time by itself, looping
 * endlessly. It behaves like the announcement carousel:
 * - looping uses clones: `visible` copies of the last items before the first and
 *   of the first items after the last, and after a slide lands in a clone area
 *   the view jumps (un-animated) to the matching real card, so no item is
 *   skipped or repeated;
 * - auto-advance runs only while there are more items than cards visible, the app
 *   is in the foreground, the user is not dragging and "reduce motion" is off;
 *   its timers and subscriptions are cleared on unmount;
 * - when every item fits in view the row is static (no clones, dots or timer).
 */
export function ResponsiveCarousel<T>({
  items,
  keyOf,
  renderItem,
  id,
  intervalMs = CAROUSEL_ADVANCE_MS,
}: ResponsiveCarouselProps<T>) {
  const styles = useThemedStyles(createStyles);
  const windowWidth = useWindowDimensions().width;
  const visible = cardsForWidth(windowWidth);
  const count = items.length;
  const looping = count > visible;

  const scrollRef = useRef<ScrollViewInstance>(null);
  const currentRef = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [width, setWidth] = useState(0);
  const [current, setCurrent] = useState(0);
  const [dragging, setDragging] = useState(false);
  const foreground = useAppForeground();
  const reduceMotion = useReduceMotion();

  // Until measured, size from the window (less Home's side padding) so cards
  // never lay out unbounded.
  const containerWidth = width > 0 ? width : Math.max(windowWidth - 32, 0);
  // `visible` slots plus the gaps between them exactly fill the container.
  const slotWidth = (containerWidth + CAROUSEL_GAP) / visible;

  const pages: { item: T; clone: boolean; index: number }[] = [];
  if (looping) {
    for (let i = count - visible; i < count; i += 1) {
      pages.push({ item: items[i], clone: true, index: i });
    }
  }
  items.forEach((item, index) => pages.push({ item, clone: false, index }));
  if (looping) {
    for (let i = 0; i < visible; i += 1) {
      pages.push({ item: items[i], clone: true, index: i });
    }
  }

  const clearSettleTimer = useCallback(() => {
    if (settleTimer.current !== null) {
      clearTimeout(settleTimer.current);
      settleTimer.current = null;
    }
  }, []);

  // Start on the first real card (after the leading clones), and again if the
  // data, the width or the number of visible cards changes.
  useEffect(() => {
    currentRef.current = 0;
    setCurrent(0);
    if (width > 0) {
      scrollRef.current?.scrollTo({
        x: looping ? visible * slotWidth : 0,
        animated: false,
      });
    }
  }, [count, width, looping, visible, slotWidth]);

  /** Lands on raw position `raw` (an index into `pages`), hopping out of a clone area. */
  const settle = useCallback(
    (raw: number) => {
      if (!looping || width === 0) {
        return;
      }
      let page = raw;
      if (raw < visible) {
        page = raw + count;
      } else if (raw >= visible + count) {
        page = raw - count;
      }
      if (page !== raw) {
        scrollRef.current?.scrollTo({ x: page * slotWidth, animated: false });
      }
      currentRef.current = page - visible;
      setCurrent(page - visible);
    },
    [looping, width, count, visible, slotWidth],
  );

  useEffect(() => {
    if (!looping || width === 0 || !foreground || dragging || reduceMotion) {
      return undefined;
    }
    const interval = setInterval(() => {
      const next = visible + currentRef.current + 1;
      scrollRef.current?.scrollTo({ x: next * slotWidth, animated: true });
      clearSettleTimer();
      settleTimer.current = setTimeout(() => settle(next), SLIDE_SETTLE_MS);
    }, intervalMs);
    return () => {
      clearInterval(interval);
      clearSettleTimer();
    };
  }, [
    looping,
    width,
    foreground,
    dragging,
    reduceMotion,
    intervalMs,
    visible,
    slotWidth,
    settle,
    clearSettleTimer,
  ]);

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(Math.round(event.nativeEvent.layout.width));
  };

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    clearSettleTimer();
    setDragging(false);
    if (width > 0) {
      settle(Math.round(event.nativeEvent.contentOffset.x / slotWidth));
    }
  };

  if (count === 0) {
    return null;
  }

  return (
    <View testID={id} onLayout={onLayout}>
      <ScrollView
        ref={scrollRef}
        horizontal
        // One card per snap, so a swipe never rests between cards.
        snapToInterval={slotWidth}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        scrollEnabled={looping}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          clearSettleTimer();
          setDragging(true);
        }}
        onScrollEndDrag={() => setDragging(false)}
        onMomentumScrollEnd={onMomentumEnd}
        testID={`${id}-scroll`}
      >
        {pages.map(({ item, clone, index }, page) => (
          <View
            key={`${keyOf(item)}-${page}`}
            style={[styles.slot, { width: slotWidth }]}
            // Clones are for the looping illusion only.
            accessibilityElementsHidden={clone}
            importantForAccessibility={clone ? 'no-hide-descendants' : 'auto'}
            testID={`${id}-${clone ? 'clone' : 'slot'}-${keyOf(items[index])}`}
          >
            {renderItem(item)}
          </View>
        ))}
      </ScrollView>
      {looping ? (
        <View
          style={styles.dots}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID={`${id}-dots`}
        >
          {items.map((item, index) => (
            <View
              key={keyOf(item)}
              testID={`${id}-dot-${index}`}
              style={[styles.dot, index === current && styles.dotActive]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  // The slot is the card's width plus the gap; `minWidth: 0` keeps content bounded.
  slot: { paddingRight: CAROUSEL_GAP, minWidth: 0 },
  dots: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.border,
  },
  dotActive: { width: 16, backgroundColor: theme.colors.primary },
});
