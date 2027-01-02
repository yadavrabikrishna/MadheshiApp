import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchField } from '../../components';
import {
  saveCalculatorSettings,
  selectActiveCalculator,
  selectEnabledCalculators,
  setActiveCalculator,
} from '../../features/calculators';
import { searchTools, type Tool } from '../../features/tools';
import { useTranslation } from '../../i18n';
import type { ToolsStackParamList } from '../../navigation/navigation.types';
import { useAppDispatch, useAppSelector } from '../../store';
import { useThemedStyles, type AppTheme } from '../../theme';
import type { CalculatorId } from '../../types/calculators';
import { ToolCard } from './ToolCard';

/** Page padding; side safe-area insets are added on top. */
const PAGE_PADDING = 16;

/**
 * The Tools catalogue: every category, always expanded, on one scrolling page.
 * Search only narrows what is shown; it is local and makes no request.
 */
export function ToolsScreen() {
  const { t, formatDigits } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<ToolsStackParamList>>();
  const dispatch = useAppDispatch();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const enabled = useAppSelector(selectEnabledCalculators);
  const active = useAppSelector(selectActiveCalculator);
  const [query, setQuery] = useState('');
  const sections = useMemo(() => searchTools(query), [query]);

  const show = (id: CalculatorId) => {
    dispatch(setActiveCalculator(id));
    navigation.navigate('Calculators');
  };

  const open = (tool: Tool) => {
    if (tool.availability !== 'available') {
      return;
    }
    // Keep the calculator already open if it belongs to the tool.
    const target = tool.calculators.includes(active)
      ? active
      : tool.calculators.find(id => enabled[id]);
    if (target !== undefined && enabled[target]) {
      show(target);
      return;
    }
    // Turned off in Calculator Settings: change that only if the user agrees.
    Alert.alert(t('tools.enable.title'), t('tools.enable.message'), [
      { text: t('tools.enable.cancel'), style: 'cancel' },
      {
        text: t('tools.enable.confirm'),
        onPress: () => {
          const next = { ...enabled };
          tool.calculators.forEach(id => {
            next[id] = true;
          });
          dispatch(saveCalculatorSettings(next));
          show(tool.calculators[0]);
        },
      },
    ]);
  };

  const count = (value: number) =>
    formatDigits(
      t(value === 1 ? 'tools.count.one' : 'tools.count.other').replace(
        '{count}',
        String(value),
      ),
    );

  return (
    <ScrollView
      testID="tools-scroll"
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: PAGE_PADDING + insets.left,
          paddingRight: PAGE_PADDING + insets.right,
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t('tools.search.placeholder')}
        accessibilityLabel={t('tools.search.label')}
        clearLabel={t('tools.search.clear')}
      />
      {sections.length === 0 ? (
        <Text style={styles.empty}>{t('tools.search.empty')}</Text>
      ) : null}
      {sections.map(({ category, tools }) => (
        <View
          key={category.id}
          testID={`tool-category-${category.id}`}
          style={styles.section}
        >
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {t(category.nameKey)}
            </Text>
            <Text style={styles.count}>{count(tools.length)}</Text>
          </View>
          {tools.map(tool => (
            <ToolCard
              key={tool.id}
              tool={tool}
              turnedOff={
                tool.availability === 'available' &&
                !tool.calculators.some(id => enabled[id])
              }
              onPress={() => open(tool)}
            />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingVertical: PAGE_PADDING, gap: 20 },
  section: { gap: 8 },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'flex-end' as const,
    justifyContent: 'space-between' as const,
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700' as const,
    color: theme.colors.text,
  },
  count: {
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  empty: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center' as const,
    color: theme.colors.textSecondary,
  },
});
