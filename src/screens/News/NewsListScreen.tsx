import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, type ReactElement } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon, type IconName } from '../../components';
import { useNewsFeed, type NewsPost } from '../../features/news';
import { useTranslation } from '../../i18n';
import type { NewsStackParamList } from '../../navigation/navigation.types';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { NewsCard } from './NewsCard';

/** List padding; side safe-area insets are added on top. */
const PAGE_PADDING = 16;

const keyExtractor = (post: NewsPost) => String(post.id);

/**
 * The News feed: the latest Madheshi.com posts, loaded a page at a time.
 * Loading, error (with retry), empty, pull-to-refresh and "load more" are all
 * handled here; tapping a post opens Article Detail with its WordPress ID.
 */
export function NewsListScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<NewsStackParamList, 'NewsList'>>();
  const feed = useNewsFeed();

  const openArticle = useCallback(
    (post: NewsPost) =>
      navigation.navigate('ArticleDetail', { articleId: post.id }),
    [navigation],
  );

  const renderItem = useCallback(
    ({ item }: { item: NewsPost }) => (
      <NewsCard post={item} onPress={openArticle} />
    ),
    [openArticle],
  );

  const renderMessage = (
    iconName: IconName,
    title: string,
    description: string,
    withRetry: boolean,
  ) => (
    <View style={styles.message}>
      <Icon name={iconName} size={52} color={theme.colors.primary} />
      <Text style={styles.messageTitle}>{title}</Text>
      <Text style={styles.messageText}>{description}</Text>
      {withRetry ? (
        <View style={styles.retry}>
          <Button
            label={t('news.feed.retry')}
            onPress={feed.retry}
            variant="primary"
          />
        </View>
      ) : null}
    </View>
  );

  let empty: ReactElement | undefined;
  if (feed.status === 'loading') {
    empty = (
      <View style={styles.message}>
        <ActivityIndicator
          size="large"
          color={theme.colors.primary}
          accessibilityLabel={t('news.feed.loading')}
        />
        <Text style={styles.messageText}>{t('news.feed.loading')}</Text>
      </View>
    );
  } else if (feed.status === 'error') {
    empty = renderMessage(
      'cloud-offline-outline',
      t('news.feed.error.title'),
      feed.errorKind === 'network'
        ? t('news.feed.error.network')
        : t('news.feed.error.server'),
      true,
    );
  } else if (feed.status === 'empty') {
    empty = renderMessage(
      'newspaper-outline',
      t('news.feed.empty.title'),
      t('news.feed.empty.description'),
      false,
    );
  }

  let footer: ReactElement | undefined;
  if (feed.isLoadingMore) {
    footer = (
      <View style={styles.footer}>
        <ActivityIndicator color={theme.colors.primary} />
        <Text style={styles.footerText}>{t('news.feed.loadingMore')}</Text>
      </View>
    );
  } else if (feed.loadMoreFailed) {
    footer = (
      <View style={styles.footer}>
        <Text style={styles.footerText}>{t('news.feed.loadMoreFailed')}</Text>
        <Button label={t('news.feed.retry')} onPress={feed.retry} />
      </View>
    );
  } else if (feed.status === 'ready' && !feed.hasMore) {
    footer = (
      <View style={styles.footer}>
        <Text style={styles.footerText}>{t('news.feed.endOfFeed')}</Text>
      </View>
    );
  }

  const notice = feed.cacheNotice ? (
    <View
      style={styles.notice}
      accessibilityRole="alert"
      testID="news-cached-notice"
    >
      <Icon
        name="cloud-offline-outline"
        size={18}
        color={theme.colors.textSecondary}
      />
      <Text style={styles.noticeText}>{t('news.feed.cachedNotice')}</Text>
    </View>
  ) : undefined;

  return (
    <FlatList
      testID="news-feed-list"
      style={styles.list}
      contentContainerStyle={[
        feed.posts.length === 0 ? styles.emptyContent : styles.content,
        {
          paddingLeft: PAGE_PADDING + insets.left,
          paddingRight: PAGE_PADDING + insets.right,
        },
      ]}
      data={feed.posts}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={notice}
      ListEmptyComponent={empty}
      ListFooterComponent={footer}
      refreshControl={
        <RefreshControl
          refreshing={feed.isRefreshing}
          onRefresh={feed.refresh}
          colors={[theme.colors.primary]}
          tintColor={theme.colors.primary}
        />
      }
      onEndReached={feed.loadMore}
      onEndReachedThreshold={0.5}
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
  notice: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginBottom: 12,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.textSecondary,
  },
  footer: { alignItems: 'center' as const, paddingVertical: 16, gap: 8 },
  footerText: { fontSize: 13, color: theme.colors.textSecondary },
});
