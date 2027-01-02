import { Pressable, Text, View } from 'react-native';

import { Icon } from '../../components';
import type { Tool } from '../../features/tools';
import { useTranslation } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

interface ToolGridCardProps {
  tool: Tool;
  /** An available tool whose calculators are all turned off in Settings. */
  turnedOff: boolean;
  onPress: () => void;
  width: number;
}

/** The compact form of a catalogue entry: icon, name and availability badge. */
export function ToolGridCard({
  tool,
  turnedOff,
  onPress,
  width,
}: ToolGridCardProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const available = tool.availability === 'available';
  const name = t(tool.nameKey);
  const status = t(
    available ? 'tools.status.available' : 'tools.status.comingSoon',
  );
  const label = [name, status, turnedOff ? t('tools.off') : undefined]
    .filter(Boolean)
    .join(', ');

  const content = (
    <>
      <Icon
        name={tool.icon}
        size={28}
        color={available ? theme.colors.primary : theme.colors.textSecondary}
      />
      <Text style={styles.name}>{name}</Text>
      <View style={[styles.badge, available && styles.badgeAvailable]}>
        <Text
          style={[styles.badgeText, available && styles.badgeTextAvailable]}
        >
          {status}
        </Text>
      </View>
    </>
  );

  return available ? (
    <Pressable
      testID={`tool-${tool.id}`}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.card,
        { width },
        pressed && styles.pressed,
      ]}
    >
      {content}
    </Pressable>
  ) : (
    <View
      testID={`tool-${tool.id}`}
      accessible
      accessibilityLabel={label}
      style={[styles.card, { width }]}
    >
      {content}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  card: {
    alignItems: 'center' as const,
    gap: 6,
    minHeight: 112,
    paddingHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.8, borderColor: theme.colors.primary },
  // Grows so the badges of one row line up at the bottom.
  name: {
    flexGrow: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '600' as const,
    textAlign: 'center' as const,
    color: theme.colors.text,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  badgeAvailable: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '600' as const,
    textAlign: 'center' as const,
    color: theme.colors.textSecondary,
  },
  badgeTextAvailable: { color: theme.colors.onPrimary },
});
