import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useCallback } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from '../../components';
import {
  selectFeaturedPost,
  useNewsFeed,
  type NewsPost,
} from '../../features/news';
import { useTranslation } from '../../i18n';
import type { RootTabParamList } from '../../navigation/navigation.types';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { NewsCard } from '../News/NewsCard';
import { HomeSection } from './HomeSection';

/**
 * Home's Featured News slot: one static card for the latest suitable post of the
 * existing News feed (same RTK Query data and offline cache as the News tab; no
 * second client). While the feed first loads it shows a compact loading line; if
 * it cannot load and nothing is cached, a short message with Retry. When there is
 * simply nothing to feature, the slot stays empty (no heading). The post's title
 * and category are shown exactly as published, whatever the app language.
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

  const featured = selectFeaturedPost(feed.posts);

  let content;
  if (featured) {
    content = <NewsCard post={featured} onPress={openArticle} featured />;
  } else if (feed.status === 'loading') {
    content = (
      <View style={styles.message} accessibilityRole="progressbar">
        <ActivityIndicator color={theme.colors.primary} />
        <Text style={styles.messageText}>{t('news.feed.loading')}</Text>
      </View>
    );
  } else if (feed.status === 'error') {
    content = (
      <View style={styles.message}>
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
});
