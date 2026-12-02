import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components';
import {
  ABOUT_LINKS,
  openExternalLink,
  type AboutLink,
  type OpenLinkResult,
} from '../../features/about';
import { useTranslation, type TranslationKey } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { getAppVersion } from '../../utils';

const COMMITMENTS: readonly TranslationKey[] = [
  'about.commitments.1',
  'about.commitments.2',
  'about.commitments.3',
  'about.commitments.4',
  'about.commitments.5',
];

interface FeatureBlock {
  id: string;
  titleKey: TranslationKey;
  bodyKeys: readonly TranslationKey[];
}

/** The implemented app features, in the order of the bottom tabs. */
const FEATURES: readonly FeatureBlock[] = [
  {
    id: 'news',
    titleKey: 'about.app.news.title',
    bodyKeys: ['about.app.news.body'],
  },
  {
    id: 'interest',
    titleKey: 'about.app.interest.title',
    bodyKeys: [
      'about.app.interest.body',
      'about.app.interest.simple',
      'about.app.interest.compound',
      'about.app.interest.time',
    ],
  },
  {
    id: 'age',
    titleKey: 'about.app.age.title',
    bodyKeys: ['about.app.age.body'],
  },
  {
    id: 'land',
    titleKey: 'about.app.land.title',
    bodyKeys: ['about.app.land.body'],
  },
];

/** The platform's official color for the active theme; the app color if none. */
function linkIconColor(link: AboutLink, isDark: boolean, fallback: string) {
  const brand = link.brandColor;
  return brand === null ? fallback : isDark ? brand.dark : brand.light;
}

/**
 * About Madheshi: the website and social links first, then the website's own
 * description and commitments, then what the app does, then the app version.
 * Everything is local text (no network); only opening a link needs a connection.
 */
export function AboutScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [linkProblem, setLinkProblem] = useState<OpenLinkResult | null>(null);

  const open = useCallback(async (link: AboutLink) => {
    const result = await openExternalLink(link.url);
    setLinkProblem(result === 'opened' ? null : result);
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
      testID="about-scroll"
    >
      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('about.links.title')}
        </Text>
        <View style={styles.grid} testID="about-links">
          {ABOUT_LINKS.map(link => (
            <Pressable
              key={link.id}
              testID={`about-link-${link.id}`}
              onPress={() => open(link)}
              accessibilityRole="link"
              accessibilityLabel={t(link.labelKey)}
              accessibilityHint={t('about.links.openHint')}
              style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
            >
              <Icon
                name={link.icon}
                size={26}
                color={linkIconColor(link, theme.isDark, theme.colors.primary)}
                testID={`about-link-icon-${link.id}`}
              />
              <Text style={styles.tileLabel} numberOfLines={2}>
                {t(link.labelKey)}
              </Text>
            </Pressable>
          ))}
        </View>
        {linkProblem === 'copied' ? (
          <Text style={styles.problem} accessibilityLiveRegion="polite">
            {t('about.link.copied')}
          </Text>
        ) : linkProblem !== null ? (
          <Text style={styles.problem} accessibilityLiveRegion="polite">
            {t('about.link.failed')}
          </Text>
        ) : (
          <Text style={styles.note}>{t('about.links.hint')}</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('about.site.title')}
        </Text>
        <Text style={styles.body}>{t('about.site.p1')}</Text>
        <Text style={styles.body}>{t('about.site.p2')}</Text>
        <Text style={styles.body}>{t('about.site.p3')}</Text>
        <Text style={styles.body}>{t('about.site.p4')}</Text>
        <Text style={styles.subTitle} accessibilityRole="header">
          {t('about.commitments.title')}
        </Text>
        {COMMITMENTS.map(key => (
          <View key={key} style={styles.bullet}>
            <Text style={styles.bulletMark}>•</Text>
            <Text style={styles.bulletText}>{t(key)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('about.app.title')}
        </Text>
        <Text style={styles.body}>{t('about.app.intro')}</Text>
        {FEATURES.map(feature => (
          <View
            key={feature.id}
            style={styles.feature}
            testID={`about-feature-${feature.id}`}
          >
            <Text style={styles.subTitle} accessibilityRole="header">
              {t(feature.titleKey)}
            </Text>
            {feature.bodyKeys.map(key => (
              <Text key={key} style={styles.body}>
                {t(key)}
              </Text>
            ))}
          </View>
        ))}
        <Text style={styles.body}>{t('about.app.basic')}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t('about.info.title')}
        </Text>
        <View style={styles.infoRow} testID="about-version">
          <Text style={styles.body}>{t('about.info.version')}</Text>
          <Text style={styles.version}>{getAppVersion()}</Text>
        </View>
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
  subTitle: {
    marginTop: 6,
    fontSize: 17,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
  body: { fontSize: 15, lineHeight: 23, color: theme.colors.text },
  note: { fontSize: 13, color: theme.colors.textSecondary },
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
  // Two columns on every width (like Home's Quick Tools); the odd tile sits left.
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    rowGap: 10,
  },
  tile: {
    width: '48%' as const,
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.8, borderColor: theme.colors.primary },
  tileLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
    color: theme.colors.text,
  },
  bullet: { flexDirection: 'row' as const, gap: 8 },
  bulletMark: { fontSize: 15, lineHeight: 23, color: theme.colors.primary },
  bulletText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 23,
    color: theme.colors.text,
  },
  feature: { gap: 6 },
  infoRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    minHeight: 44,
  },
  version: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: theme.colors.textSecondary,
  },
});
