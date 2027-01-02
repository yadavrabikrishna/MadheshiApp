import { Pressable, TextInput, View } from 'react-native';

import { Icon } from '../../components';
import { useTranslation } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

interface NewsSearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
}

export function NewsSearchField({
  value,
  onChangeText,
  onSubmit,
}: NewsSearchFieldProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.box}>
      <Icon
        name="search-outline"
        size={20}
        color={theme.colors.textSecondary}
      />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={t('news.search.placeholder')}
        placeholderTextColor={theme.colors.textSecondary}
        selectionColor={theme.colors.primary}
        returnKeyType="search"
        maxLength={100}
        autoCorrect={false}
        accessibilityLabel={t('news.search.label')}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          style={styles.clear}
          accessibilityRole="button"
          accessibilityLabel={t('news.search.clear')}
        >
          <Icon
            name="close-circle"
            size={20}
            color={theme.colors.textSecondary}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  box: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    minHeight: 48,
    paddingLeft: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    paddingVertical: 8,
  },
  clear: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
});
