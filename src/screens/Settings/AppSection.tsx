import { Pressable, Text, View } from 'react-native';

import { Icon } from '../../components';
import { checkForUpdates, completeUpdate } from '../../features/appUpdate';
import { useTranslation } from '../../i18n';
import { useAppDispatch, useAppSelector } from '../../store';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { getAppVersion } from '../../utils/appVersion';
import { useUpdateStatusText } from '../AppUpdate/useUpdateStatusText';

/** Settings > App: the app version and "Check for Updates" (Google Play in-app updates). */
export function AppSection() {
  const { t, formatDigits } = useTranslation();
  const dispatch = useAppDispatch();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const status = useAppSelector(s => s.appUpdate.status);
  const statusText = useUpdateStatusText();
  const restart = status === 'downloaded';
  // Nothing can be started while Play is working; the status line shows what is happening.
  const busy =
    status === 'checking' ||
    status === 'starting' ||
    status === 'downloading' ||
    status === 'installing';

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t('settings.app.section')}
      </Text>
      <Text style={styles.version} testID="settings-app-version">
        {t('settings.app.version').replace(
          '{version}',
          formatDigits(getAppVersion()),
        )}
      </Text>
      <Pressable
        testID="settings-check-updates"
        onPress={() => {
          if (restart) {
            dispatch(completeUpdate());
          } else {
            dispatch(checkForUpdates({ manual: true }));
          }
        }}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={t(
          restart ? 'update.row.restart' : 'update.row.title',
        )}
        accessibilityHint={t('update.row.hint')}
        accessibilityState={{ disabled: busy, busy }}
        style={[styles.row, busy && styles.busy]}
      >
        <Icon
          name={restart ? 'refresh-outline' : 'cloud-download-outline'}
          size={22}
          color={theme.colors.primary}
        />
        <View style={styles.text}>
          <Text style={styles.title}>
            {t(restart ? 'update.row.restart' : 'update.row.title')}
          </Text>
          <Text
            style={styles.status}
            accessibilityLiveRegion="polite"
            testID="settings-update-status"
          >
            {statusText}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  section: { gap: 10 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase' as const,
  },
  version: { fontSize: 14, color: theme.colors.textSecondary },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    minHeight: 56,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  busy: { opacity: 0.7 },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '600' as const, color: theme.colors.text },
  status: { fontSize: 13, lineHeight: 18, color: theme.colors.textSecondary },
});
