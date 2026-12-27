import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useCallback } from 'react';
import { Pressable, Text } from 'react-native';

import {
  selectFeaturedPosts,
  selectLatestPosts,
  useNewsFeed,
  type NewsPost,
} from '../../features/news';
import { useTranslation } from '../../i18n';
import type { RootTabParamList } from '../../navigation/navigation.types';
import { useThemedStyles, type AppTheme } from '../../theme';
import { NewsCard } from '../News/NewsCard';
import { HomeSection } from './HomeSection';

/**
 * Home's Latest News slot: a compact preview of the existing News feed (same RTK
 * Query data and offline cache as the News tab and Featured News; no second
 * request). It shows the next few posts after the featured ones, so an article is
 * never listed twice on Home. Loading, error and empty states are carried by the
 * Featured News slot, so this one simply stays empty (no heading) until it has
 * posts. Titles and categories are shown as published, whatever the app language.
 */
export function LatestNewsSection() {
  const { t } = useTranslation();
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
  const seeAll = useCallback(
    () => navigation.navigate('News', { screen: 'NewsList' }),
    [navigation],
  );

  const latest = selectLatestPosts(feed.posts, selectFeaturedPosts(feed.posts));

  return (
    <HomeSection
      id="latestNews"
      title={t('home.sections.latestNews')}
      action={
        latest.length > 0 ? (
          <Pressable
            testID="latest-news-see-all"
            onPress={seeAll}
            accessibilityRole="button"
            accessibilityLabel={t('home.latestNews.seeAll')}
            accessibilityHint={t('home.latestNews.seeAllHint')}
            hitSlop={8}
            style={({ pressed }) => [styles.seeAll, pressed && styles.pressed]}
          >
            <Text style={styles.seeAllText}>{t('home.latestNews.seeAll')}</Text>
          </Pressable>
        ) : undefined
      }
    >
      {latest.length > 0
        ? latest.map(post => (
            <NewsCard key={post.id} post={post} onPress={openArticle} compact />
          ))
        : undefined}
    </HomeSection>
  );
}

const createStyles = (theme: AppTheme) => ({
  seeAll: {
    minHeight: 44,
    justifyContent: 'center' as const,
    paddingLeft: 12,
  },
  pressed: { opacity: 0.6 },
  seeAllText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: theme.colors.primary,
  },
});
