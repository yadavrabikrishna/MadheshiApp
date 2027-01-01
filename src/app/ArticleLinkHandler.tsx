import type { NavigationContainerRef } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  View,
} from 'react-native';

import {
  NON_ARTICLE_SLUGS,
  openInBrowser,
  type IncomingArticleLink,
} from '../features/articleLinks';
import { getSlugErrorKind, newsApi } from '../features/news';
import { findCachedArticleId } from '../features/newsCache';
import { useTranslation } from '../i18n';
import type { RootStackParamList } from '../navigation/navigation.types';
import { openArticleDetail } from '../navigation/openArticleDetail';
import { useAppDispatch } from '../store';
import { useAppTheme } from '../theme';

interface ArticleLinkHandlerProps {
  link: IncomingArticleLink | null;
  onHandled: (key: number) => void;
  navigation: NavigationContainerRef<RootStackParamList>;
  navigationReady: boolean;
}

/**
 * Decides where a website link belongs: an article opens in Article Detail,
 * everything else goes back to the browser.
 */
export function ArticleLinkHandler({
  link,
  onHandled,
  navigation,
  navigationReady,
}: ArticleLinkHandlerProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const dispatch = useAppDispatch();
  const [resolving, setResolving] = useState(false);
  // Only the newest request may navigate.
  const latestRequest = useRef(0);

  const toBrowser = useCallback(
    async (url: string) => {
      if (!(await openInBrowser(url))) {
        Alert.alert(t('news.article.error.title'), url);
      }
    },
    [t],
  );

  const open = useCallback(
    async ({ url, slug }: IncomingArticleLink) => {
      latestRequest.current += 1;
      const request = latestRequest.current;
      const isStale = () => request !== latestRequest.current;

      if (slug === null || NON_ARTICLE_SLUGS.includes(slug.toLowerCase())) {
        setResolving(false);
        await toBrowser(url);
        return;
      }
      setResolving(true);

      const query = dispatch(
        newsApi.endpoints.resolveSlug.initiate(slug, { forceRefetch: true }),
      );
      const result = await query;
      query.unsubscribe();
      const cachedId = () => dispatch(findCachedArticleId(slug)).unwrap();

      if (!result.isError && result.data) {
        const match = result.data;
        // Seen here before as an article, but WordPress no longer lists it.
        const removed = match.kind === 'none' && (await cachedId()) !== null;
        if (isStale()) {
          return;
        }
        setResolving(false);
        if (match.kind === 'article') {
          openArticleDetail(navigation, match.id);
        } else if (removed) {
          openArticleDetail(navigation, 0);
        } else {
          await toBrowser(url);
        }
        return;
      }

      const errorKind = getSlugErrorKind(result.error);
      const articleId = errorKind === 'rejected' ? null : await cachedId();
      if (isStale()) {
        return;
      }
      setResolving(false);
      if (articleId !== null) {
        openArticleDetail(navigation, articleId);
        return;
      }
      Alert.alert(
        t('news.article.error.title'),
        errorKind === 'network'
          ? t('news.article.error.network')
          : t('news.article.error.server'),
        [
          { text: t('calculatorSettings.cancel'), style: 'cancel' },
          {
            text: t('news.article.openInBrowser'),
            onPress: () => toBrowser(url),
          },
          {
            text: t('news.feed.retry'),
            onPress: () => open({ key: 0, url, slug }),
          },
        ],
      );
    },
    [dispatch, navigation, t, toBrowser],
  );

  const handledKey = useRef(0);
  useEffect(() => {
    if (!navigationReady || !link || handledKey.current === link.key) {
      return;
    }
    handledKey.current = link.key;
    onHandled(link.key);
    open(link);
  }, [link, navigationReady, onHandled, open]);

  const cancel = () => {
    latestRequest.current += 1;
    setResolving(false);
  };

  return (
    <Modal visible={resolving} transparent onRequestClose={cancel}>
      <View style={styles.overlay}>
        <ActivityIndicator
          size="large"
          color={theme.colors.primary}
          accessibilityLabel={t('news.article.loading')}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
});
