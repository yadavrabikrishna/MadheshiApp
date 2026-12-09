import { memo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { Icon } from '../../components';
import { formatPostDate, type NewsPost } from '../../features/news';
import { useTranslation } from '../../i18n';
import { fillTemplate } from '../../utils/fillTemplate';
import { ArticleMeta } from './ArticleMeta';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

interface NewsCardProps {
  post: NewsPost;
  onPress: (post: NewsPost) => void;
  /**
   * The Home "featured" presentation: the author above a larger title (where
   * the category used to be), and no excerpt. The metadata row below is Date ·
   * Source. Image, fallback and accessibility are the same.
   */
  featured?: boolean;
  /**
   * The Home "latest" preview row: a small thumbnail beside the author, title
   * and Date · Source; no excerpt. Same image fallback and accessibility.
   */
  compact?: boolean;
}

/**
 * One news item: featured image (or a neutral placeholder when it is missing or
 * fails to load), title, publication date and excerpt. The WordPress title and
 * excerpt are shown exactly as published (never translated).
 */
function NewsCardComponent({
  post,
  onPress,
  featured = false,
  compact = false,
}: NewsCardProps) {
  const { t, language } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [imageFailed, setImageFailed] = useState(false);

  const title = post.title || t('news.feed.untitled');
  const date = formatPostDate(post.date, language);
  const showImage = post.imageUrl !== null && !imageFailed;
  // Home cards show the author where the category used to be; the category is not shown.
  const isHome = featured || compact;
  const byline =
    isHome && post.author
      ? fillTemplate(t('news.article.byAuthor'), { author: post.author })
      : undefined;
  // The compact row has its own test IDs, so it never clashes with a full card.
  const prefix = compact ? 'news-preview' : 'news-card';
  const label = [title, byline, date, post.sourceName, !isHome && post.author]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={() => onPress(post)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t('news.feed.openArticleHint')}
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        pressed && styles.pressed,
      ]}
      testID={compact ? `news-preview-${post.id}` : undefined}
    >
      {showImage ? (
        <Image
          testID={`${prefix}-image`}
          source={{ uri: post.imageUrl as string }}
          style={compact ? styles.compactImage : styles.image}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessible={false}
        />
      ) : (
        <View
          style={[
            compact ? styles.compactImage : styles.image,
            styles.imagePlaceholder,
          ]}
          testID={`${prefix}-image-placeholder`}
        >
          <Icon
            name="image-outline"
            size={compact ? 24 : 40}
            color={theme.colors.textSecondary}
          />
        </View>
      )}
      <View style={[styles.body, compact && styles.compactBody]}>
        {byline ? (
          <Text
            style={styles.category}
            numberOfLines={1}
            testID={`${prefix}-author`}
          >
            {byline}
          </Text>
        ) : null}
        <Text
          style={[
            styles.title,
            featured && styles.featuredTitle,
            compact && styles.compactTitle,
          ]}
          numberOfLines={compact ? 2 : 3}
        >
          {title}
        </Text>
        <ArticleMeta
          date={date}
          sourceName={post.sourceName}
          sourceUrl={post.sourceUrl}
          author={post.author}
          showAuthor={!isHome}
          testID={`${prefix}-meta-${post.id}`}
        />
        {post.excerpt && !featured && !compact ? (
          <Text style={styles.excerpt} numberOfLines={3}>
            {post.excerpt}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export const NewsCard = memo(NewsCardComponent);

const createStyles = (theme: AppTheme) => ({
  card: {
    // A phone shows full-width cards; on a tablet they stay a readable width.
    alignSelf: 'center' as const,
    width: '100%' as const,
    maxWidth: 640,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden' as const,
  },
  compactCard: { flexDirection: 'row' as const, marginBottom: 10 },
  pressed: { opacity: 0.85 },
  // The thumbnail fills the full height of the row (the text beside it can be
  // taller than a 4:3 box), at a fixed width that the text can never squeeze.
  compactImage: {
    width: 96,
    minHeight: 72,
    alignSelf: 'stretch' as const,
    flexShrink: 0,
  },
  compactBody: { flex: 1, padding: 10, justifyContent: 'center' as const },
  compactTitle: { fontSize: 15, lineHeight: 21 },
  image: { width: '100%' as const, aspectRatio: 16 / 9 },
  imagePlaceholder: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: theme.colors.background,
  },
  body: { padding: 14 },
  title: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
  category: {
    marginBottom: 6,
    fontSize: 12,
    fontWeight: '700' as const,
    color: theme.colors.primary,
  },
  featuredTitle: { fontSize: 20, lineHeight: 28 },
  excerpt: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textSecondary,
  },
});
