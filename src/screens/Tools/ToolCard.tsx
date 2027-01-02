import { Pressable, Text, View } from 'react-native';

import { Icon } from '../../components';
import type { Tool } from '../../features/tools';
import { useTranslation } from '../../i18n';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';

interface ToolCardProps {
  tool: Tool;
  /** An available tool whose calculators are all turned off in Settings. */
  turnedOff: boolean;
  onPress: () => void;
}

/** One catalogue entry. A Coming Soon tool is information only, not a button. */
export function ToolCard({ tool, turnedOff, onPress }: ToolCardProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const available = tool.availability === 'available';
  const name = t(tool.nameKey);
  const description = t(tool.descriptionKey);
  const status = t(
    available ? 'tools.status.available' : 'tools.status.comingSoon',
  );
  const note = turnedOff ? t('tools.off') : undefined;
  const label = [name, description, status, note].filter(Boolean).join(', ');

  const content = (
    <>
      <Icon
        name={tool.icon}
        size={26}
        color={available ? theme.colors.primary : theme.colors.textSecondary}
      />
      <View style={styles.text}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.description}>{description}</Text>
        <Text style={[styles.status, available && styles.statusAvailable]}>
          {status}
        </Text>
        {note ? <Text style={styles.description}>{note}</Text> : null}
      </View>
      {available ? (
        <Icon
          name="chevron-forward"
          size={18}
          color={theme.colors.textSecondary}
        />
      ) : null}
    </>
  );

  return available ? (
    <Pressable
      testID={`tool-${tool.id}`}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  ) : (
    <View
      testID={`tool-${tool.id}`}
      accessible
      accessibilityLabel={label}
      style={styles.card}
    >
      {content}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  card: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    minHeight: 72,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.8, borderColor: theme.colors.primary },
  // `flex: 1` makes long labels wrap instead of pushing the row wider.
  text: { flex: 1, gap: 2 },
  name: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600' as const,
    color: theme.colors.text,
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  status: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600' as const,
    color: theme.colors.textSecondary,
  },
  statusAvailable: { color: theme.colors.primary },
});
