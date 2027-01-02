import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '../../components';
import {
  groupOf,
  pickCalculatorForGroup,
  selectActiveCalculator,
  selectEnabledCalculators,
  setActiveCalculator,
  type CalculatorGroup,
} from '../../features/calculators';
import { useTranslation, type TranslationKey } from '../../i18n';
import type { RootTabParamList } from '../../navigation/navigation.types';
import { useAppDispatch, useAppSelector } from '../../store';
import { useAppTheme, useThemedStyles, type AppTheme } from '../../theme';
import { HomeSection } from './HomeSection';

type QuickTool =
  | { id: 'interest' | 'age' | 'land'; group: CalculatorGroup }
  | { id: 'saved'; group?: undefined };

interface QuickToolCard {
  tool: QuickTool;
  labelKey: TranslationKey;
  icon: IconName;
}

/** The approved order: Interest, Age, Land, Saved News. */
const CARDS: readonly QuickToolCard[] = [
  {
    tool: { id: 'interest', group: 'interest' },
    labelKey: 'home.quickTools.interest',
    icon: 'trending-up-outline',
  },
  {
    tool: { id: 'age', group: 'age' },
    labelKey: 'home.quickTools.age',
    icon: 'calendar-outline',
  },
  {
    tool: { id: 'land', group: 'land' },
    labelKey: 'home.quickTools.land',
    icon: 'map-outline',
  },
  {
    tool: { id: 'saved' },
    labelKey: 'home.quickTools.saved',
    icon: 'bookmarks-outline',
  },
];

/**
 * Home's Quick Tools slot: a two-column grid of shortcuts, not new destinations.
 * Interest, Age and Land select that calculator group in the existing Calculator
 * state (the same `setActiveCalculator` the Calculator screen uses) and open it
 * in the Tools tab; Saved News opens the existing Saved Articles screen in the News
 * stack. A calculator group the user turned off in Calculator Settings has no
 * enabled calculator to open, so its shortcut is not shown.
 */
export function QuickToolsSection() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const dispatch = useAppDispatch();
  const navigation =
    useNavigation<BottomTabNavigationProp<RootTabParamList, 'Home'>>();
  const enabled = useAppSelector(selectEnabledCalculators);
  const active = useAppSelector(selectActiveCalculator);

  const open = (tool: QuickTool) => {
    if (tool.id === 'saved') {
      // `initial: false` keeps the News list underneath, so Back works.
      navigation.navigate('News', {
        screen: 'SavedArticles',
        initial: false,
      });
      return;
    }
    // Keep the calculator already open in that group; else its default one.
    const target = pickCalculatorForGroup(
      tool.group,
      enabled,
      groupOf(active) === tool.group ? active : undefined,
    );
    if (target !== null) {
      dispatch(setActiveCalculator(target));
    }
    // `initial: false` keeps the Tools list underneath, so Back works.
    navigation.navigate('Calculator', {
      screen: 'Calculators',
      initial: false,
    });
  };

  const cards = CARDS.filter(
    ({ tool }) =>
      tool.id === 'saved' ||
      pickCalculatorForGroup(tool.group, enabled, undefined) !== null,
  );

  return (
    <HomeSection id="quickTools" title={t('home.sections.quickTools')}>
      {cards.length > 0 ? (
        <View style={styles.grid} testID="quick-tools-grid">
          {cards.map(({ tool, labelKey, icon }) => (
            <Pressable
              key={tool.id}
              testID={`quick-tool-${tool.id}`}
              onPress={() => open(tool)}
              accessibilityRole="button"
              accessibilityLabel={t(labelKey)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <Icon name={icon} size={28} color={theme.colors.primary} />
              <Text style={styles.label} numberOfLines={2}>
                {t(labelKey)}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : undefined}
    </HomeSection>
  );
}

const createStyles = (theme: AppTheme) => ({
  // Two columns on every screen width: each card is just under half the row.
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    rowGap: 12,
  },
  card: {
    width: '48%' as const,
    minHeight: 96,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  pressed: {
    opacity: 0.8,
    borderColor: theme.colors.primary,
  },
  label: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600' as const,
    color: theme.colors.text,
    textAlign: 'center' as const,
  },
});
