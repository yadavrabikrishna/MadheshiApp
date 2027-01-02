/** Supported app languages. `np` is this project's approved internal code for Nepali. */
export const LANGUAGES = ['en', 'np'] as const;
export type Language = (typeof LANGUAGES)[number];

export const THEME_MODES = ['light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

/** Names shown to the user, each in its own language. */
export const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  np: 'नेपाली',
};

export const DEFAULT_LANGUAGE: Language = 'en';

/** Header shortcuts are shown until the user hides them. */
export const DEFAULT_SHORTCUT_VISIBLE = true;

/**
 * The tabs the app may open on a cold start. Settings is deliberately not an
 * option, and neither are nested screens.
 */
export const STARTUP_SCREENS = ['Home', 'News', 'Calculator'] as const;
export type StartupScreen = (typeof STARTUP_SCREENS)[number];

export const DEFAULT_STARTUP_SCREEN: StartupScreen = 'Home';

export function isStartupScreen(value: unknown): value is StartupScreen {
  return STARTUP_SCREENS.some(screen => screen === value);
}

/** How the Tools catalogue is laid out. */
export const TOOLS_LAYOUTS = ['list', 'grid'] as const;
export type ToolsLayout = (typeof TOOLS_LAYOUTS)[number];

/** Applies only while nothing is saved; it is never written by itself. */
export const DEFAULT_TOOLS_LAYOUT: ToolsLayout = 'grid';

export function isToolsLayout(value: unknown): value is ToolsLayout {
  return TOOLS_LAYOUTS.some(layout => layout === value);
}

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some(language => language === value);
}

export function isThemeMode(value: unknown): value is ThemeMode {
  return THEME_MODES.some(mode => mode === value);
}
