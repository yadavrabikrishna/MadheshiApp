import { Pressable, ScrollView, Text } from 'react-native';

import type { NewsCategory } from '../../features/news';
import { useTranslation } from '../../i18n';
import { useThemedStyles, type AppTheme } from '../../theme';

interface CategoryChipsProps {
  categories: NewsCategory[];
  /** null is "All". */
  selectedId: number | null;
  onSelect: (categoryId: number | null) => void;
}

/** A horizontally scrolling single choice: All, then the categories. */
export function CategoryChips({
  categories,
  selectedId,
  onSelect,
}: CategoryChipsProps) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const chips = [{ id: null, name: t('news.categories.all') }, ...categories];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('news.categories.label')}
    >
      {chips.map(chip => {
        const selected = chip.id === selectedId;
        return (
          <Pressable
            key={chip.id ?? 'all'}
            style={[styles.chip, selected && styles.chipSelected]}
            onPress={() => onSelect(chip.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={chip.name}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {chip.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) => ({
  row: { gap: 8, paddingVertical: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center' as const,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  chipSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  label: { fontSize: 14, fontWeight: '500' as const, color: theme.colors.text },
  labelSelected: { color: theme.colors.onPrimary },
});
