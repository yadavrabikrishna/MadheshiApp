import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import {
  maybeRequestAutomaticReview,
  recordSessionLaunch,
} from '../../features/appReview';
import type { PreferencesRepository } from '../../storage';

interface AppReviewHostProps {
  preferencesRepository: PreferencesRepository;
}

/**
 * Headless lifecycle component (renders nothing) that records an app launch
 * on mount and evaluates automatic Play In-App Review eligibility only when
 * the user returns the app to the foreground from the background.
 *
 * Never prompts immediately at startup and never interrupts active tasks.
 */
export function AppReviewHost({ preferencesRepository }: AppReviewHostProps) {
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    recordSessionLaunch(preferencesRepository);
  }, [preferencesRepository]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      const previousState = appStateRef.current;
      appStateRef.current = nextState;

      if (
        (previousState === 'background' || previousState === 'inactive') &&
        nextState === 'active'
      ) {
        maybeRequestAutomaticReview(preferencesRepository);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [preferencesRepository]);

  return null;
}
