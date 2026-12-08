import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components';
import {
  CONTACT_EMAIL,
  openEmailLink,
  type OpenLinkResult,
} from '../../features/about';
import { useTranslation } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

/**
 * Contact Us (Issue #140): the contact email address, and nothing else. Tapping
 * it opens the device's email app with a `mailto:` link; when no app can open
 * it the address is copied and the screen says so (it never throws or crashes).
 */
export function ContactScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [problem, setProblem] = useState<OpenLinkResult | null>(null);

  const openEmail = useCallback(async () => {
    const result = await openEmailLink(CONTACT_EMAIL);
    setProblem(result === 'opened' ? null : result);
  }, []);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: 16 + insets.left,
          paddingRight: 16 + insets.right,
          paddingBottom: 24 + insets.bottom,
        },
      ]}
      testID="contact-scroll"
    >
      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('contact.email.label')}
        </Text>
        <Pressable
          testID="contact-email"
          onPress={openEmail}
          accessibilityRole="link"
          accessibilityLabel={CONTACT_EMAIL}
          accessibilityHint={t('contact.email.hint')}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Icon name="mail-outline" size={24} color={theme.colors.primary} />
          <Text style={styles.email}>{CONTACT_EMAIL}</Text>
        </Pressable>
        {problem !== null ? (
          <Text
            style={styles.problem}
            accessibilityLiveRegion="polite"
            testID="contact-problem"
          >
            {t(
              problem === 'copied'
                ? 'contact.email.copied'
                : 'contact.email.failed',
            )}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingTop: 16, gap: 24 },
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.8, borderColor: theme.colors.primary },
  email: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.colors.primary,
    textDecorationLine: 'underline' as const,
  },
  problem: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 10,
    padding: 12,
  },
});
