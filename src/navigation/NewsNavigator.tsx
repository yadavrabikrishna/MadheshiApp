import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useTranslation } from '../i18n';
import { ArticleDetailScreen } from '../screens/News/ArticleDetailScreen';
import { NewsListScreen } from '../screens/News/NewsListScreen';
import { NewsListHeaderRight } from '../screens/News/SavedArticlesHeaderButton';
import { SavedArticlesScreen } from '../screens/News/SavedArticlesScreen';
import { useAppTheme } from '../theme';
import { getHeaderOptions } from './headerOptions';
import type { NewsStackParamList } from './navigation.types';

const renderNewsListHeaderRight = () => <NewsListHeaderRight />;

const Stack = createNativeStackNavigator<NewsStackParamList>();

/**
 * The stack inside the News tab. The News tab itself hides its header, so each
 * screen here draws the one shared header (title + theme/language actions).
 * Because the stack lives inside the tab, the bottom tab bar stays visible.
 */
export function NewsNavigator() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Stack.Navigator
      initialRouteName="NewsList"
      screenOptions={{
        ...getHeaderOptions(theme.colors),
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen
        name="NewsList"
        component={NewsListScreen}
        options={{
          title: t('news.list.title'),
          headerRight: renderNewsListHeaderRight,
        }}
      />
      <Stack.Screen
        name="SavedArticles"
        component={SavedArticlesScreen}
        options={{ title: t('news.saved.title') }}
      />
      <Stack.Screen
        name="ArticleDetail"
        component={ArticleDetailScreen}
        options={{ title: t('news.article.title') }}
      />
    </Stack.Navigator>
  );
}
