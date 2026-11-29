import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { render, screen, userEvent } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppBootstrap } from '../app';
import { AppNavigator } from '../navigation/AppNavigator';
import type { RootTabParamList } from '../navigation/navigation.types';
import { runMigrations } from '../storage/migrations';
import { createPreferencesRepository } from '../storage/preferencesRepository';
import { getNavigationTheme, themes } from '../theme';
import {
  createRawTestDatabase,
  createTestDatabase,
} from './createTestDatabase';

/**
 * Renders the real app (store, i18n, theme, header, tabs) on a Node SQLite test
 * database and waits for the tab bar. Test files must also mock
 * `react-native-safe-area-context` and `../src/storage/database`, as the other
 * app-level tests do.
 */
export async function launchApp() {
  const navigationRef = createNavigationContainerRef<RootTabParamList>();
  const file = createRawTestDatabase();
  const user = userEvent.setup();
  await render(
    <SafeAreaProvider>
      <AppBootstrap
        initializeStorage={async () => {
          const db = createTestDatabase(file);
          await runMigrations(db);
          return createPreferencesRepository(db);
        }}
      >
        <NavigationContainer
          ref={navigationRef}
          theme={getNavigationTheme(themes.light)}
        >
          <AppNavigator />
        </NavigationContainer>
      </AppBootstrap>
    </SafeAreaProvider>,
  );
  await screen.findByRole('button', { name: /, tab, 1 of 4/ });
  return { user, navigationRef };
}
