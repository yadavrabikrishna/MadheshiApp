import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { Icon } from '../../components';
import type { Announcement } from '../../features/announcements';
import { useTranslation } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { fillTemplate } from '../../utils';

/** How long each announcement stays before the next one slides in. */
export const AUTO_ADVANCE_MS = 5000;
/** How long a programmatic slide is given before the position is settled. */
const SLIDE_SETTLE_MS = 450;

interface AnnouncementCarouselProps {
  items: readonly Announcement[];
  /** Overridable for tests; the default is {@link AUTO_ADVANCE_MS}. */
  intervalMs?: number;
}

/**
 * A horizontal, text-and-icon carousel of announcements: one card per page,
 * swipeable by hand and advancing by itself, looping endlessly.
 *
 * Looping uses one clone at each end (`[last, ...items, first]`), so the data
 * is never duplicated beyond two extra pages. After a slide lands on a clone,
 * the view jumps (without animation) to the matching real page.
 *
 * Auto-advance runs only while there are at least two items, the app is in the
 * foreground, the user is not dragging, and "reduce motion" is off. Its timers
 * and the app-state subscription are removed on unmount. Empty lists render
 * nothing; a single item is a plain card with no looping, timer or dots.
 */
export function AnnouncementCarousel({
  items,
  intervalMs = AUTO_ADVANCE_MS,
}: AnnouncementCarouselProps) {
  const { t, language, formatDigits } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const count = items.length;
  const looping = count > 1;
  const pages = looping ? [items[count - 1], ...items, items[0]] : [...items];

  const scrollRef = useRef<ScrollViewInstance>(null);
  const currentRef = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [width, setWidth] = useState(0);
  // Until the real width is measured, pages are sized from the window (less
  // Home's side padding) so text is never laid out unbounded and overflowing.
  const windowWidth = useWindowDimensions().width;
  const pageWidth = width > 0 ? width : Math.max(windowWidth - 32, 0);
  const [current, setCurrent] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [foreground, setForeground] = useState(
    AppState.currentState !== 'background' &&
      AppState.currentState !== 'inactive',
  );
  const [reduceMotion, setReduceMotion] = useState(false);

  // Pause while the app is in the background; the listener is removed on unmount.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', next =>
      setForeground(next === 'active'),
    );
    return () => subscription.remove();
  }, []);

  // Respect the system "reduce motion" setting: then nothing moves by itself.
  useEffect(() => {
    let cancelled = false;
    Promise.resolve(AccessibilityInfo.isReduceMotionEnabled?.())
      .then(enabled => {
        if (!cancelled) {
          setReduceMotion(Boolean(enabled));
        }
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      enabled => setReduceMotion(Boolean(enabled)),
    );
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  const clearSettleTimer = useCallback(() => {
    if (settleTimer.current !== null) {
      clearTimeout(settleTimer.current);
      settleTimer.current = null;
    }
  }, []);

  // Start on the first real page (index 1 when there are clones), and again if
  // the data or the width changes.
  useEffect(() => {
    currentRef.current = 0;
    setCurrent(0);
    if (width > 0) {
      scrollRef.current?.scrollTo({ x: looping ? width : 0, animated: false });
    }
  }, [count, width, looping]);

  /** Lands on page `raw` (an index into `pages`), hopping off a clone if needed. */
  const settle = useCallback(
    (raw: number) => {
      if (!looping || width === 0) {
        return;
      }
      let page = raw;
      if (raw <= 0) {
        page = count;
        scrollRef.current?.scrollTo({ x: count * width, animated: false });
      } else if (raw >= count + 1) {
        page = 1;
        scrollRef.current?.scrollTo({ x: width, animated: false });
      }
      currentRef.current = page - 1;
      setCurrent(page - 1);
    },
    [looping, width, count],
  );

  // Auto-advance. Every dependency that should pause it restarts this effect,
  // and the cleanup always clears both timers.
  useEffect(() => {
    if (!looping || width === 0 || !foreground || dragging || reduceMotion) {
      return undefined;
    }
    const interval = setInterval(() => {
      const next = currentRef.current + 2;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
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
      settle(Math.round(event.nativeEvent.contentOffset.x / width));
    }
  };

  if (count === 0) {
    return null;
  }

  return (
    <View testID="announcement-carousel" onLayout={onLayout}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={looping}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          clearSettleTimer();
          setDragging(true);
        }}
        onScrollEndDrag={() => setDragging(false)}
        onMomentumScrollEnd={onMomentumEnd}
        testID="announcement-scroll"
      >
        {pages.map((item, page) => {
          const isClone = looping && (page === 0 || page === count + 1);
          const logical = looping ? (page - 1 + count) % count : 0;
          const title = item.title[language];
          const description = item.description[language];
          const status = t(`home.announcements.${item.status}`);
          const position = fillTemplate(t('home.announcements.position'), {
            current: formatDigits(String(logical + 1)),
            total: formatDigits(String(count)),
          });
          return (
            <View
              key={`${item.id}-${page}`}
              style={[styles.page, { width: pageWidth }]}
              // The two clones are for the looping illusion only.
              accessibilityElementsHidden={isClone}
              importantForAccessibility={
                isClone ? 'no-hide-descendants' : 'auto'
              }
            >
              <View
                style={styles.card}
                accessible
                accessibilityLabel={`${title}. ${description}. ${status}`}
                accessibilityHint={looping ? position : undefined}
                testID={
                  isClone
                    ? `announcement-clone-${item.id}`
                    : `announcement-card-${item.id}`
                }
              >
                <View style={styles.iconWrap}>
                  <Icon
                    name={item.icon}
                    size={26}
                    color={theme.colors.primary}
                  />
                </View>
                <View style={styles.body}>
                  <View style={styles.metaRow}>
                    <Text style={styles.category}>
                      {t(`home.announcements.${item.category}`)}
                    </Text>
                    <Text style={styles.status}>{status}</Text>
                  </View>
                  <Text style={styles.title}>{title}</Text>
                  <Text style={styles.description}>{description}</Text>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
      {looping ? (
        <View
          style={styles.dots}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="announcement-dots"
        >
          {items.map((item, index) => (
            <View
              key={item.id}
              testID={`announcement-dot-${index}`}
              style={[styles.dot, index === current && styles.dotActive]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  // A page is exactly one carousel wide; the card fills it.
  page: { paddingRight: 1 },
  card: {
    flexGrow: 1,
    // Long words or Nepali text never paint outside the rounded card.
    overflow: 'hidden' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
    minHeight: 116,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  iconWrap: {
    flexShrink: 0,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: theme.colors.background,
  },
  // minWidth 0 lets the text column shrink to the card so its text wraps.
  body: { flex: 1, flexShrink: 1, minWidth: 0, gap: 4 },
  metaRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    gap: 8,
  },
  category: { fontSize: 12, color: theme.colors.textSecondary },
  status: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: theme.colors.primary,
  },
  title: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
  description: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.textSecondary,
  },
  dots: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.border,
  },
  dotActive: { width: 16, backgroundColor: theme.colors.primary },
});
