import { Linking, Text, View } from 'react-native';

import { useTranslation } from '../../i18n';
import { useThemedStyles, type AppTheme } from '../../theme';
import { fillTemplate } from '../../utils/fillTemplate';

interface ArticleMetaProps {
  /** The formatted publication date (empty when the post has none). */
  date: string;
  /** The original publisher (`acf.source_name`); nothing is shown when empty. */
  sourceName: string | null;
  /** The original article's http(s) address; without it the name is plain text. */
  sourceUrl: string | null;
  author: string | null;
  /** Prefix for the row (`testID`) and its parts (`-date`, `-source`, `-author`). */
  testID: string;
  /**
   * Home cards show the author above the title instead, so they leave it out of
   * the row (Date · Source only). The News list and Article Detail show it.
   */
  showAuthor?: boolean;
}

/**
 * The metadata row of an article, the same everywhere an article is shown
 * (Article Detail, the News list, Home): Date, Source, Author, in that order, on
 * ONE horizontal row spread across the full width. Only the parts that exist are
 * shown, so nothing leaves a gap or a placeholder. On a narrow screen each part
 * shrinks and wraps within its own share of the row instead of overflowing; the
 * date never wraps. Texts are shown as published (never translated); only the
 * "By" label of the author follows the app language. The source is a link only
 * when a valid address exists.
 */
export function ArticleMeta({
  date,
  sourceName,
  sourceUrl,
  author,
  testID,
  showAuthor = true,
}: ArticleMetaProps) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const hasSource = !!sourceName;
  const authorText = showAuthor ? author : null;
  if (!date && !hasSource && !authorText) {
    return null;
  }

  return (
    <View style={styles.row} testID={testID}>
      {date ? (
        <Text style={[styles.text, styles.date]} testID={`${testID}-date`}>
          {date}
        </Text>
      ) : null}
      {hasSource ? (
        sourceUrl ? (
          <Text
            style={[styles.text, styles.item, styles.source, styles.link]}
            onPress={() => {
              Linking.openURL(sourceUrl).catch(() => undefined);
            }}
            accessibilityRole="link"
            accessibilityLabel={sourceName}
            accessibilityHint={t('news.article.sourceHint')}
            testID={`${testID}-source`}
          >
            {sourceName}
          </Text>
        ) : (
          <Text
            style={[styles.text, styles.item, styles.source]}
            testID={`${testID}-source`}
          >
            {sourceName}
          </Text>
        )
      ) : null}
      {authorText ? (
        <Text
          style={[styles.text, styles.item, styles.author]}
          testID={`${testID}-author`}
        >
          {fillTemplate(t('news.article.byAuthor'), { author: authorText })}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  row: {
    marginTop: 8,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'flex-start' as const,
    gap: 8,
  },
  text: { fontSize: 13, lineHeight: 20, color: theme.colors.textSecondary },
  date: { flexShrink: 0 },
  item: { flexShrink: 1 },
  source: { textAlign: 'center' as const },
  author: { textAlign: 'right' as const },
  link: {
    color: theme.colors.primary,
    textDecorationLine: 'underline' as const,
  },
});
