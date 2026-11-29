import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { View } from 'react-native';

import { Button, ScreenPlaceholder } from '../../components';
import { useTranslation } from '../../i18n';
import type { NewsStackParamList } from '../../navigation/navigation.types';
import { useThemedStyles, type AppTheme } from '../../theme';
import { fillTemplate } from '../../utils/fillTemplate';

type ArticleDetailScreenProps = NativeStackScreenProps<
  NewsStackParamList,
  'ArticleDetail'
>;

/**
 * The Article Detail destination. It receives the article ID; fetching and
 * rendering the article belong to a later issue, so it shows a placeholder.
 * (Article text from WordPress will stay in its original Nepali: only these
 * interface strings follow the app language.)
 */
export function ArticleDetailScreen({
  route,
  navigation,
}: ArticleDetailScreenProps) {
  const { t, formatDigits } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { articleId } = route.params;

  return (
    <View style={styles.container}>
      <ScreenPlaceholder
        key={articleId}
        title={t('news.article.title')}
        description={`${t('news.article.placeholder')}\n${formatDigits(
          fillTemplate(t('news.article.idLabel'), { id: String(articleId) }),
        )}`}
        iconName="document-text-outline"
      />
      <View style={styles.actions}>
        <Button
          label={t('news.article.backToList')}
          onPress={() => navigation.goBack()}
        />
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  actions: { padding: 16 },
});
