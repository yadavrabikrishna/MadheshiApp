import { HeaderActions } from '../components';
import type { AppTheme } from '../theme';

// Module-level so the header does not remount its controls on every render.
const renderHeaderActions = () => <HeaderActions />;

/**
 * The header look shared by the tab screens and every stack above or inside
 * them (Calculator Settings, the News stack).
 */
export function getHeaderOptions(colors: AppTheme['colors']) {
  return {
    headerShown: true,
    headerTitleAlign: 'left' as const,
    headerStyle: { backgroundColor: colors.surface },
    headerTintColor: colors.text,
    headerTitleStyle: { fontSize: 18, fontWeight: '600' as const },
    headerRight: renderHeaderActions,
  };
}
