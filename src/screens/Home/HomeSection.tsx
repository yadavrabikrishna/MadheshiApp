import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { useThemedStyles, type AppTheme } from '../../theme';

interface HomeSectionProps {
  /** Stable name of the slot, used for the test ID (`home-section-<id>`). */
  id: string;
  /** The section heading, shown only when the section has content. */
  title: string;
  /** The module for this slot. Until it exists, the slot renders nothing visible. */
  children?: ReactNode;
}

/**
 * One slot of the Home dashboard (Featured News, Quick Tools, Latest News).
 * A later issue fills a slot by passing its module as `children`; the heading,
 * spacing and order are already set here. An empty slot takes no space, so Home
 * never shows an empty heading or invented placeholder content.
 */
export function HomeSection({ id, title, children }: HomeSectionProps) {
  const styles = useThemedStyles(createStyles);
  const hasContent = children !== undefined && children !== null;

  return (
    <View
      testID={`home-section-${id}`}
      style={hasContent ? styles.section : undefined}
    >
      {hasContent ? (
        <>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {children}
        </>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) => ({
  section: { marginTop: 24 },
  title: {
    marginBottom: 12,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
});
