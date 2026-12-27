import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon, type IconName } from '../../components';
import {
  loadSavedArticles,
  removeBookmark,
  selectSavedArticles,
  selectSavedArticlesStatus,
  type SavedArticleSummary,
} from '../../features/bookmarks';
import { useTranslation } from '../../i18n';
import type { NewsStackParamList } from '../../navigation/navigation.types';
import { useAppDispatch, useAppSelector } from '../../store';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { SavedArticleCard } from './SavedArticleCard';

/** List padding; side safe-area insets are added on top. */
const PAGE_PADDING = 16;

const keyExtractor = (item: SavedArticleSummary) => String(item.id);

/**
 * Saved News: the articles bookmarked on this device, read from SQLite. Opening
 * one shows its stored snapshot with no network request. Removing one updates
 * the list at once (after SQLite has been updated).
 */
export function SavedArticlesScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const navigation =
    useNavigation<
      NativeStackNavigationProp<NewsStackParamList, 'SavedArticles'>
    >();
  const items = useAppSelector(selectSavedArticles);
  const status = useAppSelector(selectSavedArticlesStatus);

  // Reload whenever the screen is shown, so an article saved since is included.
  useFocusEffect(
    useCallback(() => {
      dispatch(loadSavedArticles());
    }, [dispatch]),
  );

  const open = useCallback(
    (item: SavedArticleSummary) =>
      navigation.navigate('ArticleDetail', {
        articleId: item.id,
        fromSaved: true,
      }),
    [navigation],
  );
  const remove = useCallback(
    (item: SavedArticleSummary) => {
      dispatch(removeBookmark(item.id));
    },
    [dispatch],
  );
  const reload = useCallback(() => {
    dispatch(loadSavedArticles());
  }, [dispatch]);

  const renderMessage = (
    iconName: IconName,
    title: string,
    description: string,
    withRetry: boolean,
  ): ReactElement => (
    <View style={styles.message}>
      <Icon name={iconName} size={52} color={theme.colors.primary} />
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={styles.messageText}>{description}</Text>
      {withRetry ? (
        <View style={styles.retry}>
          <Button label={t('news.feed.retry')} onPress={reload} />
        </View>
      ) : null}
    </View>
  );

  let empty: ReactElement | undefined;
  if (items.length === 0) {
    if (status === 'error') {
      empty = renderMessage(
        'cloud-offline-outline',
        t('news.saved.error.title'),
        t('news.saved.error.description'),
        true,
      );
    } else if (status === 'ready') {
      empty = renderMessage(
        'bookmark-outline',
        t('news.saved.empty.title'),
        t('news.saved.empty.description'),
        false,
      );
    } else {
      empty = (
        <View style={styles.message}>
          <ActivityIndicator
            size="large"
            color={theme.colors.primary}
            accessibilityLabel={t('news.saved.loading')}
          />
          <Text style={styles.messageText}>{t('news.saved.loading')}</Text>
        </View>
      );
    }
  }

  return (
    <FlatList
      testID="saved-articles-list"
      style={styles.list}
      contentContainerStyle={[
        items.length === 0 ? styles.emptyContent : styles.content,
        {
          paddingLeft: PAGE_PADDING + insets.left,
          paddingRight: PAGE_PADDING + insets.right,
        },
      ]}
      data={items}
      keyExtractor={keyExtractor}
      renderItem={({ item }) => (
        <SavedArticleCard item={item} onOpen={open} onRemove={remove} />
      )}
      ListEmptyComponent={empty}
    />
  );
}

const createStyles = (theme: AppTheme) => ({
  list: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: PAGE_PADDING },
  emptyContent: { flexGrow: 1, padding: PAGE_PADDING },
  message: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 24,
  },
  messageTitle: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: '700' as const,
    color: theme.colors.text,
    textAlign: 'center' as const,
  },
  messageText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textSecondary,
    textAlign: 'center' as const,
  },
  retry: { marginTop: 20, minWidth: 160 },
});
