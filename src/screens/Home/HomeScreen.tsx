import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '../../i18n';
import { useThemedStyles, type AppTheme } from '../../theme';
import { HomeGreeting } from './HomeGreeting';
import { FeaturedNewsSection } from './FeaturedNewsSection';
import { HomeSection } from './HomeSection';
import { QuickToolsSection } from './QuickToolsSection';

/** Horizontal and vertical page padding; side safe-area insets are added on top. */
const PAGE_PADDING = 16;

/**
 * The Home dashboard: a scrollable page below the shared header and above the
 * tab bar (both provided by the tab navigator, so there is no second header and
 * the tab bar stays visible).
 *
 * Content order is fixed: greeting, Featured News, Quick Tools, Latest News. The
 * three sections are empty slots for the follow-up issues, which pass their
 * module as the section's children without changing this layout.
 */
export function HomeScreen() {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      testID="home-scroll"
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: PAGE_PADDING + insets.left,
          paddingRight: PAGE_PADDING + insets.right,
        },
      ]}
    >
      <HomeGreeting />
      <FeaturedNewsSection />
      <QuickToolsSection />
      <HomeSection id="latestNews" title={t('home.sections.latestNews')} />
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingVertical: PAGE_PADDING, paddingBottom: 24 },
});
