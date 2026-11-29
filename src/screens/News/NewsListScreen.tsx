import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, Text, View } from 'react-native';

import { Icon, ScreenPlaceholder } from '../../components';
import { useTranslation } from '../../i18n';
import type { NewsStackParamList } from '../../navigation/navigation.types';
import { useThemedStyles, type AppTheme } from '../../theme';
import { PLACEHOLDER_ARTICLE_ID } from './placeholderArticle';

/**
 * The News list destination. Real articles arrive with the WordPress feed issue;
 * until then it shows the placeholder plus ONE clearly labelled demo item that
 * opens ArticleDetail, so the navigation flow is usable.
 */
export function NewsListScreen() {
  const { t } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<NewsStackParamList, 'NewsList'>>();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.container}>
      <ScreenPlaceholder
        title={t('news.list.title')}
        description={t('screens.news.description')}
        iconName="newspaper-outline"
      />
      <Pressable
        onPress={() =>
          navigation.navigate('ArticleDetail', {
            articleId: PLACEHOLDER_ARTICLE_ID,
          })
        }
        accessibilityRole="button"
        accessibilityLabel={t('news.list.openDemo')}
        accessibilityHint={t('news.list.openDemoHint')}
        style={styles.item}
      >
        <View style={styles.itemText}>
          <Text style={styles.itemTitle}>{t('news.list.demoItemTitle')}</Text>
          <Text style={styles.itemNote}>{t('news.list.demoItemNote')}</Text>
        </View>
        <Icon name="chevron-forward" size={22} color={styles.chevron.color} />
      </Pressable>
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  item: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    minHeight: 56,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  itemText: { flex: 1, marginRight: 12 },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.colors.text,
  },
  itemNote: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    color: theme.colors.textSecondary,
  },
  chevron: { color: theme.colors.textSecondary },
});
