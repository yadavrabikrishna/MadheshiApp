import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchField, SegmentedControl } from '../../components';
import {
  saveCalculatorSettings,
  selectActiveCalculator,
  selectEnabledCalculators,
  setActiveCalculator,
} from '../../features/calculators';
import { selectToolsLayout, setToolsLayout } from '../../features/preferences';
import { gridColumns, searchTools, type Tool } from '../../features/tools';
import { useTranslation } from '../../i18n';
import type { ToolsStackParamList } from '../../navigation/navigation.types';
import { useAppDispatch, useAppSelector } from '../../store';
import { useThemedStyles, type AppTheme } from '../../theme';
import type { CalculatorId } from '../../types/calculators';
import { TOOLS_LAYOUTS } from '../../types/preferences';
import { ToolCard } from './ToolCard';
import { ToolGridCard } from './ToolGridCard';

/** Page padding; side safe-area insets are added on top. */
const PAGE_PADDING = 16;
/** Space between grid cards. */
const GRID_GAP = 8;

const LAYOUT_LABEL_KEYS = {
  list: 'tools.layout.list',
  grid: 'tools.layout.grid',
} as const;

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
  const layout = useAppSelector(selectToolsLayout);
  const { width, fontScale } = useWindowDimensions();
  const contentWidth = width - insets.left - insets.right - 2 * PAGE_PADDING;
  const columns = gridColumns(contentWidth, fontScale, GRID_GAP);
  // Rounded down so a full row can never be wider than the page.
  const cardWidth = Math.floor(
    (contentWidth - GRID_GAP * (columns - 1)) / columns,
  );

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
      <SegmentedControl
        options={TOOLS_LAYOUTS.map(value => ({
          value,
          label: t(LAYOUT_LABEL_KEYS[value]),
        }))}
        value={layout}
        onChange={value => dispatch(setToolsLayout(value))}
        accessibilityLabel={t('tools.layout.label')}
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
          <View style={layout === 'grid' ? styles.grid : styles.list}>
            {tools.map(tool => {
              const props = {
                tool,
                turnedOff:
                  tool.availability === 'available' &&
                  !tool.calculators.some(id => enabled[id]),
                onPress: () => open(tool),
              };
              return layout === 'grid' ? (
                <ToolGridCard key={tool.id} {...props} width={cardWidth} />
              ) : (
                <ToolCard key={tool.id} {...props} />
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingVertical: PAGE_PADDING, gap: 20 },
  section: { gap: 8 },
  list: { gap: 8 },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: GRID_GAP,
  },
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
