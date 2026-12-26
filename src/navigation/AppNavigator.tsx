import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon, useReportBottomBar, type IconName } from '../components';
import { selectStartupScreen } from '../features/preferences';
import { useTranslation, type TranslationKey } from '../i18n';
import { AboutScreen } from '../screens/About/AboutScreen';
import { ContactScreen } from '../screens/Contact/ContactScreen';
import { HelpScreen } from '../screens/Help/HelpScreen';
import { CalculatorScreen } from '../screens/Calculator/CalculatorScreen';
import { CalculatorSettingsScreen } from '../screens/Settings/CalculatorSettingsScreen';
import { HomeScreen } from '../screens/Home/HomeScreen';
import { SettingsScreen } from '../screens/Settings/SettingsScreen';
import { useAppSelector } from '../store';
import { useAppTheme } from '../theme';
import { getHeaderOptions } from './headerOptions';
import { NewsNavigator } from './NewsNavigator';
import type { RootStackParamList, RootTabParamList } from './navigation.types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

interface TabIconProps {
  focused: boolean;
  color: string;
  size: number;
}

/** One stable render function per tab (filled icon when focused, outline otherwise). */
function createTabIcon(filled: IconName, outline: IconName) {
  return function TabIcon({ focused, color, size }: TabIconProps) {
    return <Icon name={focused ? filled : outline} size={size} color={color} />;
  };
}

const TABS: {
  name: keyof RootTabParamList;
  /** The bottom-tab label (and accessibility name). */
  labelKey: TranslationKey;
  /** The top header title when it differs from the tab label (Home shows the app name). */
  headerTitleKey?: TranslationKey;
  component: () => React.JSX.Element;
  /** Extra tab options (the News tab hides its header: its stack draws them). */
  options?: { headerShown: boolean };
  icon: (props: TabIconProps) => React.JSX.Element;
}[] = [
  {
    name: 'Home',
    labelKey: 'tabs.home',
    headerTitleKey: 'screens.home.headerTitle',
    component: HomeScreen,
    icon: createTabIcon('home', 'home-outline'),
  },
  {
    name: 'News',
    labelKey: 'tabs.news',
    component: NewsNavigator,
    icon: createTabIcon('newspaper', 'newspaper-outline'),
    options: { headerShown: false },
  },
  {
    name: 'Calculator',
    labelKey: 'tabs.calculator',
    component: CalculatorScreen,
    icon: createTabIcon('calculator', 'calculator-outline'),
  },
  {
    name: 'Settings',
    labelKey: 'tabs.settings',
    component: SettingsScreen,
    icon: createTabIcon('settings', 'settings-outline'),
  },
];

/**
 * Fills the tab bar behind its buttons (it draws nothing) to report the bar's
 * real height, which React Navigation does not expose outside the navigator.
 */
function TabBarMeasure() {
  const onLayout = useReportBottomBar();
  return (
    <View
      testID="tab-bar-measure"
      style={StyleSheet.absoluteFill}
      onLayout={onLayout}
    />
  );
}

const renderTabBarMeasure = () => <TabBarMeasure />;

/** The four bottom tabs. Unchanged; they now sit inside the root stack. */
function TabNavigator() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { colors } = theme;
  // The startup screen applies on a cold start only: it is read once, when the
  // tabs first mount (saved preferences are loaded before the app UI renders).
  // Changing the setting later, or switching tabs, never moves the current tab.
  const startupScreen = useRef(useAppSelector(selectStartupScreen)).current;

  return (
    <Tab.Navigator
      initialRouteName={startupScreen}
      screenOptions={{
        ...getHeaderOptions(colors),

        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500', marginBottom: 4 },
        tabBarHideOnKeyboard: true,
        tabBarBackground: renderTabBarMeasure,
      }}
    >
      {TABS.map(tab => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            title: t(tab.headerTitleKey ?? tab.labelKey),
            tabBarLabel: t(tab.labelKey),
            tabBarIcon: tab.icon,
            ...tab.options,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <Stack.Navigator initialRouteName="Tabs">
      {/* The tabs draw their own headers. */}
      <Stack.Screen
        name="Tabs"
        component={TabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="CalculatorSettings"
        component={CalculatorSettingsScreen}
        options={{
          ...getHeaderOptions(theme.colors),
          title: t('calculatorSettings.title'),
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      />
      <Stack.Screen
        name="About"
        component={AboutScreen}
        options={{
          ...getHeaderOptions(theme.colors),
          title: t('about.title'),
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      />
      <Stack.Screen
        name="Help"
        component={HelpScreen}
        options={{
          ...getHeaderOptions(theme.colors),
          title: t('help.title'),
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      />
      <Stack.Screen
        name="Contact"
        component={ContactScreen}
        options={{
          ...getHeaderOptions(theme.colors),
          title: t('contact.title'),
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      />
    </Stack.Navigator>
  );
}
