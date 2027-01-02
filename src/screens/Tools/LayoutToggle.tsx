import { Pressable, View } from 'react-native';

import { Icon, type IconName } from '../../components';
import { useTranslation, type TranslationKey } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { TOOLS_LAYOUTS, type ToolsLayout } from '../../types/preferences';

const OPTIONS: Record<
  ToolsLayout,
  { icon: IconName; selectedIcon: IconName; labelKey: TranslationKey }
> = {
  list: {
    icon: 'list-outline',
    selectedIcon: 'list',
    labelKey: 'tools.layout.list',
  },
  grid: {
    icon: 'grid-outline',
    selectedIcon: 'grid',
    labelKey: 'tools.layout.grid',
  },
};

interface LayoutToggleProps {
  value: ToolsLayout;
  onChange: (value: ToolsLayout) => void;
}

/** The compact, icon-only List/Grid choice (a radio group). */
export function LayoutToggle({ value, onChange }: LayoutToggleProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View
      style={styles.container}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('tools.layout.label')}
    >
      {TOOLS_LAYOUTS.map(layout => {
        const selected = layout === value;
        const option = OPTIONS[layout];
        return (
          <Pressable
            key={layout}
            testID={`tools-layout-${layout}`}
            style={styles.target}
            onPress={() => onChange(layout)}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityLabel={t(option.labelKey)}
          >
            <View style={[styles.mark, selected && styles.markSelected]}>
              <Icon
                name={selected ? option.selectedIcon : option.icon}
                size={18}
                color={
                  selected ? theme.colors.onPrimary : theme.colors.textSecondary
                }
              />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  container: {
    flexDirection: 'row' as const,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  // The touch target is larger than the highlight drawn inside it.
  target: {
    width: 44,
    minHeight: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  mark: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  markSelected: { backgroundColor: theme.colors.primary },
});
