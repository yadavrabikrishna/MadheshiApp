import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { ScreenPlaceholder } from '../../components';
import { useTranslation } from '../../i18n';
import type { NewsStackParamList } from '../../navigation/navigation.types';

type ArticleDetailScreenProps = NativeStackScreenProps<
  NewsStackParamList,
  'ArticleDetail'
>;

/**
 * The Article Detail destination. It receives the WordPress post ID; fetching and
 * rendering the article belong to a later issue, so it shows a placeholder.
 * (Article text from WordPress will stay in its original Nepali: only these
 * interface strings follow the app language.)
 */
export function ArticleDetailScreen({ route }: ArticleDetailScreenProps) {
  const { t } = useTranslation();

  return (
    <ScreenPlaceholder
      key={route.params.articleId}
      title={t('news.article.title')}
      description={t('news.article.placeholder')}
      iconName="document-text-outline"
    />
  );
}
