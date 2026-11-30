import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, StyleSheet, View } from 'react-native';

import { HeaderActions, Icon } from '../../components';
import { useTranslation } from '../../i18n';
import type { NewsStackParamList } from '../../navigation/navigation.types';
import { useAppTheme } from '../../theme';

/**
 * The News List header's right side: the Saved articles entry point, then the
 * shared theme/language actions (unchanged).
 */
export function NewsListHeaderRight() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<NewsStackParamList, 'NewsList'>>();

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => navigation.navigate('SavedArticles')}
        accessibilityRole="button"
        accessibilityLabel={t('news.saved.entryLabel')}
        hitSlop={4}
        style={styles.button}
      >
        <Icon name="bookmarks-outline" size={22} color={theme.colors.text} />
      </Pressable>
      <HeaderActions />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
