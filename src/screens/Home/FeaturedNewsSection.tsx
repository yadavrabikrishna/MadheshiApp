import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Icon } from '../../components';
import {
  selectFeaturedPosts,
  useNewsFeed,
  type NewsPost,
} from '../../features/news';
import { useTranslation } from '../../i18n';
import type { RootTabParamList } from '../../navigation/navigation.types';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { NewsCard } from '../News/NewsCard';
import { HomeSection } from './HomeSection';
import { ResponsiveCarousel } from './ResponsiveCarousel';

/**
 * Home's Featured News slot: a looping carousel of the newest suitable posts
 * (up to 4; 1 / 2 / 3 cards visible by screen width) of the existing News feed (same RTK Query data and offline cache as the News tab; no
 * second client). This slot also owns the news STATUS for all of Home (Latest
 * News stays silent), so there is never a duplicate message or Retry:
 * - first load: a skeleton card of the same shape (no layout jump);
 * - saved copy shown after a failed refresh: the card plus a short "saved on this
 *   device, may be out of date" notice with Try again (the saved copy is never
 *   erased by the failure);
 * - nothing available and the request failed: a friendly message with Try again;
 * - a genuinely empty feed: a short "no news yet" message with Try again.
 * The post's title and category are shown exactly as published, whatever the app
 * language; raw error text is never shown.
 */
export function FeaturedNewsSection() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const navigation =
    useNavigation<BottomTabNavigationProp<RootTabParamList, 'Home'>>();
  const feed = useNewsFeed();

  const openArticle = useCallback(
    (post: NewsPost) =>
      // `initial: false` keeps the News list under the article, so Back works.
      navigation.navigate('News', {
        screen: 'ArticleDetail',
        params: { articleId: post.id },
        initial: false,
      }),
    [navigation],
  );

  const featured = selectFeaturedPosts(feed.posts);

  let content;
  if (featured.length > 0) {
    content = (
      <>
        {feed.cacheNotice ? (
          <View
            style={styles.notice}
            accessibilityRole="alert"
            testID="news-state-cached-notice"
          >
            <Icon
              name="cloud-offline-outline"
              size={18}
              color={theme.colors.textSecondary}
            />
            <Text style={styles.noticeText}>{t('news.feed.cachedNotice')}</Text>
            <Pressable
              onPress={feed.retry}
              accessibilityRole="button"
              accessibilityLabel={t('news.feed.retry')}
              hitSlop={8}
              style={styles.noticeRetry}
            >
              <Text style={styles.noticeRetryText}>{t('news.feed.retry')}</Text>
            </Pressable>
          </View>
        ) : null}
        <ResponsiveCarousel
          id="featured-news-carousel"
          items={featured}
          keyOf={post => post.id}
          renderItem={post => (
            <NewsCard post={post} onPress={openArticle} featured />
          )}
        />
      </>
    );
  } else if (feed.status === 'loading') {
    content = (
      <View
        accessible
        style={styles.skeleton}
        accessibilityRole="progressbar"
        accessibilityLabel={t('news.feed.loading')}
        testID="news-state-skeleton"
      >
        <View style={styles.skeletonImage} />
        <View style={styles.skeletonBody}>
          <View style={styles.skeletonLine} />
          <View style={[styles.skeletonLine, styles.skeletonShort]} />
        </View>
      </View>
    );
  } else if (feed.status === 'error') {
    content = (
      <View style={styles.message} testID="news-state-error">
        <Text style={styles.messageTitle}>{t('news.feed.error.title')}</Text>
        <Text style={styles.messageText}>
          {feed.errorKind === 'network'
            ? t('news.feed.error.network')
            : t('news.feed.error.server')}
        </Text>
        <View style={styles.retry}>
          <Button label={t('news.feed.retry')} onPress={feed.retry} />
        </View>
      </View>
    );
  } else if (feed.status === 'empty' || feed.status === 'ready') {
    // An empty feed, or one with no post that can be shown.
    content = (
      <View style={styles.message} testID="news-state-empty">
        <Text style={styles.messageTitle}>{t('news.feed.empty.title')}</Text>
        <Text style={styles.messageText}>
          {t('home.news.empty.description')}
        </Text>
        <View style={styles.retry}>
          <Button label={t('news.feed.retry')} onPress={feed.refresh} />
        </View>
      </View>
    );
  }

  return (
    <HomeSection id="featuredNews" title={t('home.sections.featuredNews')}>
      {content}
    </HomeSection>
  );
}

const createStyles = (theme: AppTheme) => ({
  message: {
    alignItems: 'center' as const,
    gap: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  messageTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: theme.colors.text,
    textAlign: 'center' as const,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textSecondary,
    textAlign: 'center' as const,
  },
  retry: { marginTop: 4, minWidth: 160 },
  notice: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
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
  noticeRetry: { minHeight: 44, justifyContent: 'center' as const },
  noticeRetryText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: theme.colors.primary,
  },
  // Same chrome and proportions as the featured card, so nothing jumps.
  skeleton: {
    alignSelf: 'center' as const,
    width: '100%' as const,
    maxWidth: 640,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden' as const,
  },
  skeletonImage: {
    width: '100%' as const,
    aspectRatio: 16 / 9,
    backgroundColor: theme.colors.border,
  },
  skeletonBody: { padding: 14, gap: 10 },
  skeletonLine: {
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.border,
  },
  skeletonShort: { width: '60%' as const },
});
