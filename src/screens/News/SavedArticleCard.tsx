import { memo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { Icon } from '../../components';
import {
  selectBookmarkFailure,
  selectIsBookmarkPending,
  type SavedArticleSummary,
} from '../../features/bookmarks';
import { formatPostDate } from '../../features/news';
import { useTranslation } from '../../i18n';
import { useAppSelector } from '../../store';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { fillTemplate } from '../../utils/fillTemplate';

interface SavedArticleCardProps {
  item: SavedArticleSummary;
  onOpen: (item: SavedArticleSummary) => void;
  onRemove: (item: SavedArticleSummary) => void;
}

/**
 * One saved article in the Saved News list: thumbnail (or placeholder), title,
 * author and publication date as saved, and a Remove button. The title/author
 * are the WordPress text, never translated.
 */
function SavedArticleCardComponent({
  item,
  onOpen,
  onRemove,
}: SavedArticleCardProps) {
  const { t, language } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [imageFailed, setImageFailed] = useState(false);
  const isPending = useAppSelector(selectIsBookmarkPending(item.id));
  const failure = useAppSelector(selectBookmarkFailure(item.id));

  const title = item.title || t('news.feed.untitled');
  const date = formatPostDate(item.date, language);
  const byline = [
    item.author
      ? fillTemplate(t('news.article.byAuthor'), { author: item.author })
      : null,
    date || null,
  ]
    .filter(Boolean)
    .join(' · ');
  const showImage = item.imageUrl !== null && !imageFailed;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Pressable
          onPress={() => onOpen(item)}
          accessibilityRole="button"
          accessibilityLabel={byline ? `${title}, ${byline}` : title}
          accessibilityHint={t('news.saved.openHint')}
          style={({ pressed }) => [styles.open, pressed && styles.pressed]}
        >
          {showImage ? (
            <Image
              testID="saved-card-image"
              source={{ uri: item.imageUrl as string }}
              style={styles.thumb}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
              accessible={false}
            />
          ) : (
            <View
              style={[styles.thumb, styles.thumbPlaceholder]}
              testID="saved-card-image-placeholder"
            >
              <Icon
                name="image-outline"
                size={28}
                color={theme.colors.textSecondary}
              />
            </View>
          )}
          <View style={styles.text}>
            <Text style={styles.title} numberOfLines={3}>
              {title}
            </Text>
            {byline ? (
              <Text style={styles.meta} numberOfLines={2}>
                {byline}
              </Text>
            ) : null}
            {item.readable ? null : (
              <Text style={styles.warning}>
                {t('news.saved.unreadableNote')}
              </Text>
            )}
          </View>
        </Pressable>
        <Pressable
          onPress={() => onRemove(item)}
          disabled={isPending}
          accessibilityRole="button"
          accessibilityLabel={fillTemplate(t('news.saved.removeLabel'), {
            title,
          })}
          accessibilityState={{ busy: isPending, disabled: isPending }}
          style={[styles.remove, isPending && styles.pressed]}
          hitSlop={4}
        >
          <Icon name="trash-outline" size={22} color={theme.colors.error} />
        </Pressable>
      </View>
      {failure === 'remove' ? (
        <Text style={styles.error} accessibilityRole="alert">
          {t('news.bookmark.error.remove')}
        </Text>
      ) : null}
    </View>
  );
}

export const SavedArticleCard = memo(SavedArticleCardComponent);

const createStyles = (theme: AppTheme) => ({
  card: {
    alignSelf: 'center' as const,
    width: '100%' as const,
    maxWidth: 640,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden' as const,
  },
  row: { flexDirection: 'row' as const, alignItems: 'stretch' as const },
  open: { flex: 1, flexDirection: 'row' as const, padding: 12, gap: 12 },
  pressed: { opacity: 0.85 },
  thumb: { width: 88, height: 66, borderRadius: 8 },
  thumbPlaceholder: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: theme.colors.background,
  },
  text: { flex: 1 },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
  meta: { marginTop: 4, fontSize: 12, color: theme.colors.textSecondary },
  warning: { marginTop: 6, fontSize: 12, color: theme.colors.error },
  remove: {
    width: 48,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  error: {
    paddingHorizontal: 12,
    paddingBottom: 10,
    fontSize: 13,
    color: theme.colors.error,
  },
});
