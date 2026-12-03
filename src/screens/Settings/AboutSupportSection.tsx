import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '../../components';
import { useTranslation, type TranslationKey } from '../../i18n';
import type { RootStackParamList } from '../../navigation/navigation.types';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

type EntryId = 'about' | 'help' | 'privacy';

interface SupportEntry {
  id: EntryId;
  icon: IconName;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
}

/** The approved order. Website and Facebook links belong inside About Madheshi. */
const ENTRIES: readonly SupportEntry[] = [
  {
    id: 'about',
    icon: 'information-circle-outline',
    labelKey: 'settings.support.about',
    descriptionKey: 'settings.support.about.description',
  },
  {
    id: 'help',
    icon: 'help-circle-outline',
    labelKey: 'settings.support.help',
    descriptionKey: 'settings.support.help.description',
  },
  {
    id: 'privacy',
    icon: 'shield-checkmark-outline',
    labelKey: 'settings.support.privacy',
    descriptionKey: 'settings.support.privacy.description',
  },
];

/**
 * Where each entry goes once its destination exists (a screen in the navigation
 * structure, or an official URL). An entry without an opener is shown disabled
 * as "Coming soon", so nothing in Settings is a dead tap, a placeholder screen or
 * a guessed link. Register the opener here when the destination is delivered.
 */
function useOpeners(): Partial<Record<EntryId, () => void>> {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return {
    about: () => navigation.navigate('About'),
    help: () => navigation.navigate('Help'),
  };
}

/** The "About & Support" group of the Settings screen (three entries). */
export function AboutSupportSection() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const openers = useOpeners();

  return (
    <View style={styles.section} testID="settings-about-support">
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t('settings.support.section')}
      </Text>
      {ENTRIES.map(({ id, icon, labelKey, descriptionKey }) => {
        const open = openers[id];
        const available = open !== undefined;
        return (
          <Pressable
            key={id}
            testID={`settings-support-${id}`}
            style={[styles.row, !available && styles.unavailable]}
            onPress={open}
            disabled={!available}
            accessibilityRole="button"
            accessibilityLabel={t(labelKey)}
            accessibilityHint={
              available ? t(descriptionKey) : t('settings.support.comingSoon')
            }
            accessibilityState={{ disabled: !available }}
          >
            <Icon name={icon} size={24} color={theme.colors.primary} />
            <View style={styles.text}>
              <Text style={styles.label}>{t(labelKey)}</Text>
              <Text style={styles.description}>{t(descriptionKey)}</Text>
            </View>
            {available ? (
              <Icon
                name="chevron-forward"
                size={20}
                color={theme.colors.textSecondary}
              />
            ) : (
              <Text style={styles.comingSoon}>
                {t('settings.support.comingSoon')}
              </Text>
            )}
          </Pressable>
        );
      })}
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
  row: {
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  unavailable: { opacity: 0.6 },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 16, color: theme.colors.text },
  description: { fontSize: 13, color: theme.colors.textSecondary },
  comingSoon: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: theme.colors.textSecondary,
  },
});
