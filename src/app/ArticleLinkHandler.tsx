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
  findKnownArticleId,
  findOfflineArticle,
} from '../features/articleLinks/localArticle';
import {
  isArticleCandidate,
  openInBrowser,
  type IncomingArticleLink,
} from '../features/articleLinks';
import {
  getArticleErrorKind,
  getSlugErrorKind,
  newsApi,
} from '../features/news';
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

      if (slug === null || !isArticleCandidate(url)) {
        setResolving(false);
        await toBrowser(url);
        return;
      }
      setResolving(true);

      // The buttons do nothing once a newer link has replaced this request.
      const showFailure = (kind: 'network' | 'server') => {
        setResolving(false);
        Alert.alert(
          t('news.article.error.title'),
          kind === 'network'
            ? t('news.article.error.network')
            : t('news.article.error.server'),
          [
            { text: t('calculatorSettings.cancel'), style: 'cancel' },
            {
              text: t('news.article.openInBrowser'),
              onPress: () => {
                if (!isStale()) {
                  toBrowser(url);
                }
              },
            },
            {
              text: t('news.feed.retry'),
              onPress: () => {
                if (!isStale()) {
                  open({ key: 0, url, slug });
                }
              },
            },
          ],
        );
      };

      const query = dispatch(
        newsApi.endpoints.resolveSlug.initiate(slug, { forceRefetch: true }),
      );
      const result = await query;
      query.unsubscribe();
      if (isStale()) {
        return;
      }

      if (result.isError || !result.data) {
        const errorKind = getSlugErrorKind(result.error);
        if (errorKind === 'rejected') {
          showFailure('server');
          return;
        }
        const offline = await dispatch(findOfflineArticle(slug)).unwrap();
        if (isStale()) {
          return;
        }
        if (!offline) {
          showFailure(errorKind);
          return;
        }
        setResolving(false);
        openArticleDetail(navigation, offline.articleId, {
          fromSaved: offline.fromSaved,
        });
        return;
      }

      const match = result.data;
      if (match.kind === 'article') {
        setResolving(false);
        openArticleDetail(navigation, match.id);
        return;
      }

      // Seen here before under this address: it was renamed or removed.
      const knownId =
        match.kind === 'none'
          ? await dispatch(findKnownArticleId(slug)).unwrap()
          : null;
      if (isStale()) {
        return;
      }
      if (knownId === null) {
        setResolving(false);
        await toBrowser(url);
        return;
      }

      // On success Article Detail reuses this cached response.
      const byId = dispatch(
        newsApi.endpoints.getArticle.initiate(knownId, { forceRefetch: true }),
      );
      const article = await byId;
      byId.unsubscribe();
      if (isStale()) {
        return;
      }
      const errorKind = article.isError
        ? getArticleErrorKind(article.error)
        : null;
      if (errorKind === 'network' || errorKind === 'server') {
        showFailure(errorKind);
        return;
      }
      setResolving(false);
      openArticleDetail(navigation, knownId, {
        unavailable: errorKind === 'notFound',
      });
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
