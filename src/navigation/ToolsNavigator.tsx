import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useTranslation } from '../i18n';
import { CalculatorScreen } from '../screens/Calculator/CalculatorScreen';
import { ToolsScreen } from '../screens/Tools/ToolsScreen';
import { useAppTheme } from '../theme';
import { getHeaderOptions } from './headerOptions';
import type { ToolsStackParamList } from './navigation.types';

const Stack = createNativeStackNavigator<ToolsStackParamList>();

/**
 * The stack inside the Tools tab: the catalogue, and the calculators opened from
 * it. The tab bar stays visible on both.
 */
export function ToolsNavigator() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Stack.Navigator
      initialRouteName="ToolsList"
      screenOptions={{
        ...getHeaderOptions(theme.colors),
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen
        name="ToolsList"
        component={ToolsScreen}
        options={{ title: t('tabs.tools') }}
      />
      {/* The screen names itself after the visible calculator. */}
      <Stack.Screen name="Calculators" component={CalculatorScreen} />
    </Stack.Navigator>
  );
}
