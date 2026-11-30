import { Pressable, Text, View } from 'react-native';

import { Icon } from '../../components';
import {
  addBookmark,
  removeBookmark,
  selectBookmarkFailure,
  selectIsBookmarkPending,
  selectIsBookmarked,
} from '../../features/bookmarks';
import type { NewsArticle } from '../../features/news';
import { useTranslation } from '../../i18n';
import { useAppDispatch, useAppSelector } from '../../store';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

interface BookmarkButtonProps {
  article: NewsArticle;
}

/**
 * Saves the article being read to the device (its complete snapshot, in SQLite)
 * or removes it again. Shows the current state, and says so when saving or
 * removing failed (the saved state is then unchanged).
 */
export function BookmarkButton({ article }: BookmarkButtonProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const dispatch = useAppDispatch();
  const isBookmarked = useAppSelector(selectIsBookmarked(article.id));
  const isPending = useAppSelector(selectIsBookmarkPending(article.id));
  const failure = useAppSelector(selectBookmarkFailure(article.id));

  const toggle = () => {
    if (isBookmarked) {
      dispatch(removeBookmark(article.id));
    } else {
      dispatch(addBookmark(article));
    }
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={toggle}
        disabled={isPending}
        accessibilityRole="button"
        accessibilityLabel={
          isBookmarked
            ? t('news.bookmark.removeLabel')
            : t('news.bookmark.saveLabel')
        }
        accessibilityState={{
          selected: isBookmarked,
          busy: isPending,
          disabled: isPending,
        }}
        style={({ pressed }) => [
          styles.button,
          isBookmarked && styles.buttonActive,
          (pressed || isPending) && styles.dimmed,
        ]}
      >
        <Icon
          name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
          size={20}
          color={theme.colors.primary}
        />
        <Text style={styles.label}>
          {isBookmarked ? t('news.bookmark.saved') : t('news.bookmark.save')}
        </Text>
      </Pressable>
      {failure ? (
        <Text style={styles.error} accessibilityRole="alert">
          {failure === 'save'
            ? t('news.bookmark.error.save')
            : t('news.bookmark.error.remove')}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  wrapper: { marginTop: 14, alignItems: 'flex-start' as const },
  button: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  buttonActive: { backgroundColor: theme.colors.surface },
  dimmed: { opacity: 0.6 },
  label: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: theme.colors.primary,
  },
  error: { marginTop: 8, fontSize: 13, color: theme.colors.error },
});
