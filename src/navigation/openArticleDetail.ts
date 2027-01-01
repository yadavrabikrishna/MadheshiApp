import {
  CommonActions,
  StackActions,
  type NavigationContainerRef,
  type NavigationState,
  type PartialState,
} from '@react-navigation/native';

import type {
  NewsStackParamList,
  RootStackParamList,
} from './navigation.types';

type AnyState = NavigationState | PartialState<NavigationState> | undefined;

const childState = (state: AnyState, name: string): AnyState =>
  state?.routes.find(route => route.name === name)?.state;

/**
 * Shows the Article Detail screen inside the News tab for a WordPress post ID,
 * with the News list (or whatever was open there) behind it.
 */
export function openArticleDetail(
  navigation: NavigationContainerRef<RootStackParamList>,
  articleId: number,
  options: Pick<
    NewsStackParamList['ArticleDetail'],
    'fromSaved' | 'unavailable'
  > = {},
) {
  const params = { articleId, ...options };
  const news = childState(
    childState(navigation.getRootState(), 'Tabs'),
    'News',
  );
  const top = news?.routes[news.index ?? news.routes.length - 1];

  if (news?.key && top?.name === 'ArticleDetail') {
    // Bring the News tab forward, closing any screen above the tabs.
    navigation.dispatch(
      CommonActions.navigate('Tabs', { screen: 'News' }, { pop: true }),
    );
    const shown = top.params as NewsStackParamList['ArticleDetail'];
    if (
      shown.articleId !== articleId ||
      Boolean(shown.fromSaved) !== Boolean(options.fromSaved) ||
      Boolean(shown.unavailable) !== Boolean(options.unavailable)
    ) {
      // `navigate` would only swap the params of the article on screen.
      navigation.dispatch({
        ...StackActions.push('ArticleDetail', params),
        target: news.key,
      });
    }
    return;
  }

  navigation.navigate(
    'Tabs',
    {
      screen: 'News',
      params: {
        screen: 'ArticleDetail',
        params,
        initial: false,
      },
    },
    { pop: true },
  );
}
