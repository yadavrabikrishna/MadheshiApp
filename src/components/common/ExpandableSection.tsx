import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { Icon } from './Icon';

export interface ExpandableSectionProps {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  /** Spoken after the title, describing what the control does. */
  hint?: string;
  /** `category` is a top-level group; `item` is a row nested inside one. */
  variant?: 'category' | 'item';
  /**
   * An optional control drawn in the header, to the left of the chevron. It is
   * a sibling of the header button (never inside it), so both stay pressable.
   */
  headerAccessory?: ReactNode;
  testID?: string;
  children: ReactNode;
}

/**
 * A header that shows or hides its content. The header is one button that
 * reports `expanded` to screen readers; the content is only mounted while open.
 */
export function ExpandableSection({
  title,
  expanded,
  onToggle,
  hint,
  variant = 'item',
  headerAccessory,
  testID,
  children,
}: ExpandableSectionProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const isCategory = variant === 'category';

  return (
    <View style={isCategory ? styles.category : styles.item} testID={testID}>
      <Pressable
        testID={testID ? `${testID}-header` : undefined}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={hint}
        accessibilityState={{ expanded }}
        style={({ pressed }) => [
          styles.header,
          isCategory ? styles.categoryHeader : styles.itemHeader,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={isCategory ? styles.categoryTitle : styles.itemTitle}
          accessibilityRole="header"
        >
          {title}
        </Text>
        <Icon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.colors.textSecondary}
        />
      </Pressable>
      {headerAccessory ? (
        <View style={styles.accessory}>{headerAccessory}</View>
      ) : null}
      {expanded ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  category: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    overflow: 'hidden' as const,
  },
  item: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  header: {
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  categoryHeader: { minHeight: 56 },
  itemHeader: {},
  pressed: { opacity: 0.7 },
  accessory: {
    position: 'absolute' as const,
    top: 0,
    right: 46,
    height: 48,
    justifyContent: 'center' as const,
  },
  categoryTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
  itemTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600' as const,
    color: theme.colors.text,
  },
  content: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
});
