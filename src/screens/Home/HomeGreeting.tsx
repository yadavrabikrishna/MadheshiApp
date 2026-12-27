import { Text, View } from 'react-native';

import { useTranslation } from '../../i18n';
import { useThemedStyles, type AppTheme } from '../../theme';
import { HomeAnnouncements } from './HomeAnnouncements';

/**
 * The compact greeting at the top of Home: a short hello and a one-line
 * subtitle in the app language. Deliberately plain (no hero banner or image).
 * Not a heading role: the screen's single heading is the shared header title.
 * Below it sits the "Coming to Madheshi" announcement carousel (Issue #154).
 */
export function HomeGreeting() {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.container} testID="home-greeting">
      <Text style={styles.title}>{t('home.greeting.title')}</Text>
      <Text style={styles.subtitle}>{t('home.greeting.subtitle')}</Text>
      <HomeAnnouncements />
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: { paddingVertical: 4 },
  title: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.textSecondary,
  },
});
