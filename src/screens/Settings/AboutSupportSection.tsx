import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '../../components';
import {
  PRIVACY_POLICY_URL,
  openExternalLink,
  shareApp,
  type OpenLinkResult,
} from '../../features/about';
import { openPlayStoreListing } from '../../features/appReview';
import { useTranslation, type TranslationKey } from '../../i18n';
import type { RootStackParamList } from '../../navigation/navigation.types';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

type EntryId = 'about' | 'help' | 'privacy' | 'contact' | 'rate' | 'share';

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
  {
    id: 'contact',
    icon: 'mail-outline',
    labelKey: 'settings.support.contact',
    descriptionKey: 'settings.support.contact.description',
  },
  {
    id: 'rate',
    icon: 'star-outline',
    labelKey: 'settings.support.rate',
    descriptionKey: 'settings.support.rate.description',
  },
  {
    id: 'share',
    icon: 'share-social-outline',
    labelKey: 'settings.support.share',
    descriptionKey: 'settings.support.share.description',
  },
];

/**
 * Where each entry goes once its destination exists (a screen in the navigation
 * structure, or an official URL). An entry without an opener is shown disabled
 * as "Coming soon", so nothing in Settings is a dead tap, a placeholder screen or
 * a guessed link. Register the opener here when the destination is delivered.
 */
function useOpeners(
  openPrivacyPolicy: () => void,
  rate: () => void,
  share: () => void,
): Partial<Record<EntryId, () => void>> {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return {
    about: () => navigation.navigate('About'),
    help: () => navigation.navigate('Help'),
    privacy: openPrivacyPolicy,
    contact: () => navigation.navigate('Contact'),
    rate,
    share,
  };
}

/** The "About & Support" group of the Settings screen (five entries; Privacy Policy opens the official web page). */
export function AboutSupportSection() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  // Privacy Policy is the official web page: it opens through the shared
  // external-link handling (https only, never throws, copies the address when
  // nothing can open it). Its text is not copied into the app.
  const [privacyProblem, setPrivacyProblem] = useState<OpenLinkResult | null>(
    null,
  );
  const openPrivacyPolicy = useCallback(async () => {
    const result = await openExternalLink(PRIVACY_POLICY_URL);
    setPrivacyProblem(result === 'opened' ? null : result);
  }, []);
  // Rate opens the public Google Play listing (native market:// intent on
  // Android, browser fallback if the Play Store app is unavailable).
  const rate = useCallback(() => {
    openPlayStoreListing();
  }, []);
  // Share App opens the system share sheet (React Native's built-in Share).
  const share = useCallback(() => {
    shareApp(t('settings.support.share.message'));
  }, [t]);
  const openers = useOpeners(openPrivacyPolicy, rate, share);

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
              available
                ? t(
                    id === 'privacy'
                      ? 'settings.support.privacy.hint'
                      : descriptionKey,
                  )
                : t('settings.support.comingSoon')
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
      {privacyProblem !== null ? (
        <Text
          style={styles.problem}
          accessibilityLiveRegion="polite"
          testID="settings-support-privacy-problem"
        >
          {t(
            privacyProblem === 'copied'
              ? 'settings.support.privacy.copied'
              : 'settings.support.privacy.failed',
          )}
        </Text>
      ) : null}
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
  problem: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    padding: 12,
  },
  comingSoon: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: theme.colors.textSecondary,
  },
});
