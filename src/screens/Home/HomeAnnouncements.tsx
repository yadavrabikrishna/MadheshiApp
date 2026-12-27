import { Text, View } from 'react-native';

import {
  useAnnouncements,
  type AnnouncementProvider,
} from '../../features/announcements';
import { useTranslation } from '../../i18n';
import { useThemedStyles, type AppTheme } from '../../theme';
import { AnnouncementCarousel } from './AnnouncementCarousel';

/**
 * The "Coming to Madheshi" block under the greeting: a heading and the
 * carousel, fed by an announcement provider (bundled data by default). With no
 * announcements it renders nothing, so Home never shows an empty heading.
 */
export function HomeAnnouncements({
  provider,
}: {
  provider?: AnnouncementProvider;
}) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const items = useAnnouncements(provider);

  if (items.length === 0) {
    return null;
  }
  return (
    <View style={styles.container} testID="home-announcements">
      <Text style={styles.heading} accessibilityRole="header">
        {t('home.announcements.title')}
      </Text>
      <AnnouncementCarousel items={items} />
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: { marginTop: 16, gap: 10 },
  heading: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
});
