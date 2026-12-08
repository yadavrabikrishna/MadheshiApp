import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Fragment, useEffect, type ReactElement } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { Button, Icon, type IconName } from '../../components';
import {
  formatPostDate,
  getArticleErrorKind,
  useGetArticleQuery,
} from '../../features/news';
import { saveCachedArticle } from '../../features/newsCache';
import { useTranslation } from '../../i18n';
import type { NewsStackParamList } from '../../navigation/navigation.types';
import { useAppDispatch } from '../../store';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { fillTemplate } from '../../utils/fillTemplate';
import { ArticleContent, ArticleImage } from './ArticleContent';
import { BookmarkButton } from './BookmarkButton';
import { ShareButton } from './ShareButton';
import { useCachedArticle } from './useCachedArticle';
import { useSavedArticle } from './useSavedArticle';

type ArticleDetailScreenProps = NativeStackScreenProps<
  NewsStackParamList,
  'ArticleDetail'
>;

/**
 * The full article for one WordPress post ID: featured image, title, author,
 * date, categories and the complete content. The article text is shown exactly
 * as published (never translated); only the labels around it follow the app
 * language.
 */
export function ArticleDetailScreen({ route }: ArticleDetailScreenProps) {
  const { t, language } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { articleId, fromSaved = false } = route.params;
  const isValidId = Number.isInteger(articleId) && articleId > 0;

  // A saved article is read from its SQLite snapshot: no WordPress request.
  const {
    data: onlineArticle,
    error,
    isError,
    isFetching,
    refetch,
  } = useGetArticleQuery(articleId, { skip: !isValidId || fromSaved });
  const saved = useSavedArticle(articleId, fromSaved && isValidId);

  // Each successfully fetched article is kept for offline reading; when the
  // request fails (offline / server error, not "not found") the kept copy is shown.
  const dispatch = useAppDispatch();
  useEffect(() => {
    if (onlineArticle) {
      dispatch(saveCachedArticle(onlineArticle));
    }
  }, [dispatch, onlineArticle]);
  const requestFailed = isError && !isFetching && !onlineArticle;
  const canUseCache =
    requestFailed && getArticleErrorKind(error) !== 'notFound' && !fromSaved;
  const cached = useCachedArticle(articleId, canUseCache);

  const article = fromSaved
    ? saved.article ?? undefined
    : onlineArticle ?? cached.article ?? undefined;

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
          <Button label={t('news.feed.retry')} onPress={() => refetch()} />
        </View>
      ) : null}
    </View>
  );

  if (!isValidId) {
    return (
      <View style={styles.screen}>
        {renderMessage(
          'document-text-outline',
          t('news.article.notFound.title'),
          t('news.article.notFound.description'),
          false,
        )}
      </View>
    );
  }

  const loadingView = (
    <View style={styles.screen}>
      <View style={styles.message}>
        <ActivityIndicator
          size="large"
          color={theme.colors.primary}
          accessibilityLabel={t('news.article.loading')}
        />
        <Text style={styles.messageText}>{t('news.article.loading')}</Text>
      </View>
    </View>
  );

  if (fromSaved && !article) {
    return saved.status === 'loading' ? (
      loadingView
    ) : (
      <View style={styles.screen}>
        {renderMessage(
          'document-text-outline',
          t('news.saved.unavailable.title'),
          t('news.saved.unavailable.description'),
          false,
        )}
      </View>
    );
  }

  if (!article) {
    if (canUseCache && cached.status === 'loading') {
      return loadingView;
    }
    if (isError && !isFetching) {
      const kind = getArticleErrorKind(error);
      return (
        <View style={styles.screen}>
          {kind === 'notFound'
            ? renderMessage(
                'document-text-outline',
                t('news.article.notFound.title'),
                t('news.article.notFound.description'),
                false,
              )
            : renderMessage(
                'cloud-offline-outline',
                t('news.article.error.title'),
                kind === 'network'
                  ? t('news.article.error.network')
                  : t('news.article.error.server'),
                true,
              )}
        </View>
      );
    }
    return loadingView;
  }

  const date = formatPostDate(article.date, language);
  const title = article.title || t('news.feed.untitled');
  const sourceUrl = article.sourceUrl;
  const metaParts: { id: string; node: ReactElement }[] = [];
  if (date) {
    metaParts.push({ id: 'date', node: <Text>{date}</Text> });
  }
  if (article.sourceName) {
    metaParts.push({
      id: 'source',
      node: sourceUrl ? (
        <Text
          style={styles.sourceLink}
          onPress={() => {
            Linking.openURL(sourceUrl).catch(() => undefined);
          }}
          accessibilityRole="link"
          accessibilityLabel={article.sourceName}
          accessibilityHint={t('news.article.sourceHint')}
          testID="article-source"
        >
          {article.sourceName}
        </Text>
      ) : (
        <Text testID="article-source">{article.sourceName}</Text>
      ),
    });
  }
  if (article.author) {
    metaParts.push({
      id: 'author',
      node: (
        <Text>
          {fillTemplate(t('news.article.byAuthor'), {
            author: article.author,
          })}
        </Text>
      ),
    });
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      testID="article-scroll"
    >
      <View style={styles.column}>
        {article.imageUrl ? (
          <View style={styles.hero}>
            <ArticleImage
              url={article.imageUrl}
              alt={article.imageAlt}
              testID="article-hero-image"
              rounded
            />
          </View>
        ) : null}
        <Text style={styles.title} accessibilityRole="header" selectable>
          {title}
        </Text>
        {metaParts.length ? (
          // One wrapping line: Date · Source · Author. Only the parts that
          // exist are shown, so a missing part leaves no gap or separator.
          <Text style={styles.metaText} testID="article-meta">
            {metaParts.map((part, index) => (
              <Fragment key={part.id}>
                {index > 0 ? <Text>{' · '}</Text> : null}
                {part.node}
              </Fragment>
            ))}
          </Text>
        ) : null}
        {article.categories.length ? (
          <View style={styles.categories}>
            {article.categories.map(name => (
              <Text key={name} style={styles.category}>
                {name}
              </Text>
            ))}
          </View>
        ) : null}
        <View style={styles.divider} />
        {article.blocks.length ? (
          <ArticleContent blocks={article.blocks} />
        ) : (
          <Text style={styles.messageText}>
            {article.isProtected
              ? t('news.article.protected')
              : t('news.article.noContent')}
          </Text>
        )}
        <View style={styles.actions}>
          <BookmarkButton article={article} />
          <ShareButton article={article} />
        </View>
      </View>
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16, paddingBottom: 32 },
  // A phone uses the full width; on a tablet the text stays a readable width.
  column: {
    width: '100%' as const,
    maxWidth: 720,
    alignSelf: 'center' as const,
  },
  hero: { marginBottom: 16 },
  title: {
    fontSize: 24,
    lineHeight: 36,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
  metaText: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 22,
    color: theme.colors.textSecondary,
  },
  sourceLink: {
    color: theme.colors.primary,
    textDecorationLine: 'underline' as const,
  },
  categories: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    marginTop: 10,
  },
  category: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: theme.colors.primary,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  actions: {
    marginTop: 24,
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: 12,
  },
  divider: {
    height: 1,
    marginVertical: 16,
    backgroundColor: theme.colors.border,
  },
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
