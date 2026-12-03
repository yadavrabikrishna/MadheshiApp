import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExpandableSection } from '../../components';
import {
  HELP_CATEGORIES,
  type HelpBlock,
  type HelpBlockKind,
} from '../../features/help';
import { useTranslation, type TranslationKey } from '../../i18n';
import { useThemedStyles, type AppTheme } from '../../theme';

const KIND_LABEL: Record<Exclude<HelpBlockKind, 'text'>, TranslationKey> = {
  steps: 'help.kind.steps',
  formula: 'help.kind.formula',
  example: 'help.kind.example',
};

function Block({ block }: { block: HelpBlock }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);

  if (block.kind === 'text') {
    return <Text style={styles.body}>{t(block.textKey)}</Text>;
  }
  const label = t(KIND_LABEL[block.kind]);
  return (
    <View
      style={[styles.box, block.kind === 'formula' && styles.formulaBox]}
      accessible
      accessibilityLabel={`${label}. ${t(block.textKey)}`}
      testID={`help-block-${block.kind}`}
    >
      <Text style={styles.boxLabel} importantForAccessibility="no">
        {label}
      </Text>
      <Text
        style={[styles.body, block.kind === 'formula' && styles.formulaText]}
        importantForAccessibility="no"
      >
        {t(block.textKey)}
      </Text>
    </View>
  );
}

/**
 * Help & FAQ: six expandable categories (News, Interest, Age, Land, Basic Calculator and General),
 * each with questions that open to answers, step-by-step guides, formulas and
 * worked examples. All text is bundled in the app's translations, so the screen
 * never uses the network.
 */
export function HelpScreen() {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());

  const toggle = useCallback((id: string) => {
    setOpen(current => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }, []);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: 16 + insets.left,
          paddingRight: 16 + insets.right,
          paddingBottom: 24 + insets.bottom,
        },
      ]}
      testID="help-scroll"
    >
      <Text style={styles.intro}>{t('help.intro')}</Text>
      {HELP_CATEGORIES.map(category => {
        const categoryOpen = open.has(category.id);
        return (
          <ExpandableSection
            key={category.id}
            variant="category"
            testID={`help-category-${category.id}`}
            title={t(category.titleKey)}
            expanded={categoryOpen}
            onToggle={() => toggle(category.id)}
            hint={t(categoryOpen ? 'help.hint.hide' : 'help.hint.show')}
          >
            {category.items.map(item => {
              const key = `${category.id}.${item.id}`;
              const itemOpen = open.has(key);
              return (
                <ExpandableSection
                  key={key}
                  testID={`help-item-${key}`}
                  title={t(item.questionKey)}
                  expanded={itemOpen}
                  onToggle={() => toggle(key)}
                  hint={t(
                    itemOpen ? 'help.hint.hideAnswer' : 'help.hint.showAnswer',
                  )}
                >
                  {item.blocks.map(block => (
                    <Block key={block.textKey} block={block} />
                  ))}
                </ExpandableSection>
              );
            })}
          </ExpandableSection>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingTop: 16, gap: 12 },
  intro: { fontSize: 14, lineHeight: 21, color: theme.colors.textSecondary },
  body: { fontSize: 15, lineHeight: 23, color: theme.colors.text },
  box: {
    gap: 4,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  formulaBox: { borderColor: theme.colors.primary },
  boxLabel: {
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
    color: theme.colors.primary,
    textTransform: 'uppercase' as const,
  },
  formulaText: { fontWeight: '600' as const },
});
