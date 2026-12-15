import { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';

/** True while the app is in the foreground; the listener is removed on unmount. */
export function useAppForeground(): boolean {
  const [foreground, setForeground] = useState(
    AppState.currentState !== 'background' &&
      AppState.currentState !== 'inactive',
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', next =>
      setForeground(next === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return foreground;
}

/** The system "reduce motion" setting, kept live; subscriptions are removed on unmount. */
export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);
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
  return reduceMotion;
}
