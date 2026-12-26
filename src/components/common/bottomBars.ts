import {
  useCallback,
  useId,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import type { LayoutChangeEvent } from 'react-native';

/**
 * The measured heights of the bars fixed to the bottom of the window (the tab
 * bar, a screen's action footer), so that something floating over the whole app
 * can stay above them. Each height includes the bar's own system inset.
 */
const heights = new Map<string, number>();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const notify = () => listeners.forEach(listener => listener());
const tallest = () => Math.max(0, ...heights.values());

/** The height of the tallest bottom bar on screen; 0 before any is measured. */
export function useBottomBarHeight(): number {
  return useSyncExternalStore(subscribe, tallest);
}

/**
 * Returns the `onLayout` handler of a bottom bar. Pass `active: false` while
 * the bar is covered by another screen, so it stops counting.
 */
export function useReportBottomBar(active = true) {
  const id = useId();
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    if (!active) {
      return undefined;
    }
    heights.set(id, height);
    notify();
    return () => {
      heights.delete(id);
      notify();
    };
  }, [id, height, active]);

  return useCallback((event: LayoutChangeEvent) => {
    setHeight(event.nativeEvent.layout.height);
  }, []);
}
