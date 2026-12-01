import { memo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { Icon } from '../../components';
import { formatPostDate, type NewsPost } from '../../features/news';
import { useTranslation } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

interface NewsCardProps {
  post: NewsPost;
  onPress: (post: NewsPost) => void;
  /**
   * The Home "featured" presentation: the first category above a larger title,
   * and no excerpt. Image, fallback, date and accessibility are the same.
   */
  featured?: boolean;
}

/**
 * One news item: featured image (or a neutral placeholder when it is missing or
 * fails to load), title, publication date and excerpt. The WordPress title and
 * excerpt are shown exactly as published (never translated).
 */
function NewsCardComponent({ post, onPress, featured = false }: NewsCardProps) {
  const { t, language } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [imageFailed, setImageFailed] = useState(false);

  const title = post.title || t('news.feed.untitled');
  const date = formatPostDate(post.date, language);
  const showImage = post.imageUrl !== null && !imageFailed;
  const category = featured ? post.categories[0] : undefined;
  const label = [title, category, date].filter(Boolean).join(', ');

  return (
    <Pressable
      onPress={() => onPress(post)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t('news.feed.openArticleHint')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {showImage ? (
        <Image
          testID="news-card-image"
          source={{ uri: post.imageUrl as string }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessible={false}
        />
      ) : (
        <View
          style={[styles.image, styles.imagePlaceholder]}
          testID="news-card-image-placeholder"
        >
          <Icon
            name="image-outline"
            size={40}
            color={theme.colors.textSecondary}
          />
        </View>
      )}
      <View style={styles.body}>
        {category ? (
          <Text
            style={styles.category}
            numberOfLines={1}
            testID="news-card-category"
          >
            {category}
          </Text>
        ) : null}
        <Text
          style={[styles.title, featured && styles.featuredTitle]}
          numberOfLines={3}
        >
          {title}
        </Text>
        {date ? <Text style={styles.date}>{date}</Text> : null}
        {post.excerpt && !featured ? (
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
  pressed: { opacity: 0.85 },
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
  date: {
    marginTop: 6,
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  excerpt: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textSecondary,
  },
});
