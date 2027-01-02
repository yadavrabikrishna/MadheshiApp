import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import type { PreferencesRepository } from '../../storage';
import {
  DEFAULT_LANGUAGE,
  DEFAULT_SHORTCUT_VISIBLE,
  DEFAULT_STARTUP_SCREEN,
  DEFAULT_TOOLS_LAYOUT,
  type Language,
  type StartupScreen,
  type ThemeMode,
  type ToolsLayout,
} from '../../types/preferences';

export type PreferenceKey =
  | 'theme'
  | 'language'
  | 'showThemeShortcut'
  | 'showLanguageShortcut'
  | 'showBookmarksShortcut'
  | 'startupScreen'
  | 'toolsLayout';

export interface PreferencesState {
  /** False until saved preferences are loaded; the app UI waits for this. */
  hydrated: boolean;
  theme: ThemeMode;
  language: Language;
  /** Whether the theme / language buttons appear in the top-right header. */
  showThemeShortcut: boolean;
  showLanguageShortcut: boolean;
  /** Whether the bookmarks icon appears in the News header. */
  showBookmarksShortcut: boolean;
  /** The tab opened on a cold start (read once when the navigator mounts). */
  startupScreen: StartupScreen;
  /** List or Grid view of the Tools catalogue. */
  toolsLayout: ToolsLayout;
  /**
   * Set when the latest value of a preference could not be written to SQLite.
   * The new value still applies for this session, but it is NOT durable.
   */
  saveErrors: Record<PreferenceKey, string | null>;
  /** Set when saved preferences could not be read at startup (defaults used). */
  loadError: string | null;
}

/** Everything the thunks need from outside Redux; injected so tests can fake it. */
export interface PreferencesThunkExtra {
  preferencesRepository: PreferencesRepository;
  getSystemTheme: () => ThemeMode;
}

type ThunkConfig = { extra: PreferencesThunkExtra };

/** Redux passes thunk errors as plain serialized objects, not `Error` instances. */
function messageOf(error: { message?: string }): string {
  return error.message ?? 'Unknown storage error';
}

/**
 * Load saved preferences. Missing values fall back to the system theme / English.
 * If SQLite cannot be read at all, the same defaults are used and the failure is
 * reported through `loadError` (shown in Settings) instead of blocking startup.
 */
export const hydratePreferences = createAsyncThunk<
  {
    theme: ThemeMode;
    language: Language;
    showThemeShortcut: boolean;
    showLanguageShortcut: boolean;
    showBookmarksShortcut: boolean;
    startupScreen: StartupScreen;
    toolsLayout: ToolsLayout;
    loadError: string | null;
  },
  void,
  ThunkConfig
>('preferences/hydrate', async (_, { extra }) => {
  try {
    const stored = await extra.preferencesRepository.load();
    return {
      theme: stored.theme ?? extra.getSystemTheme(),
      language: stored.language ?? DEFAULT_LANGUAGE,
      showThemeShortcut: stored.showThemeShortcut ?? DEFAULT_SHORTCUT_VISIBLE,
      showLanguageShortcut:
        stored.showLanguageShortcut ?? DEFAULT_SHORTCUT_VISIBLE,
      showBookmarksShortcut:
        stored.showBookmarksShortcut ?? DEFAULT_SHORTCUT_VISIBLE,
      startupScreen: stored.startupScreen ?? DEFAULT_STARTUP_SCREEN,
      toolsLayout: stored.toolsLayout ?? DEFAULT_TOOLS_LAYOUT,
      loadError: null,
    };
  } catch (error) {
    return {
      theme: extra.getSystemTheme(),
      language: DEFAULT_LANGUAGE,
      showThemeShortcut: DEFAULT_SHORTCUT_VISIBLE,
      showLanguageShortcut: DEFAULT_SHORTCUT_VISIBLE,
      showBookmarksShortcut: DEFAULT_SHORTCUT_VISIBLE,
      startupScreen: DEFAULT_STARTUP_SCREEN,
      toolsLayout: DEFAULT_TOOLS_LAYOUT,
      loadError:
        error instanceof Error ? error.message : 'Unknown storage error',
    };
  }
});

/**
 * Change the theme. The reducer applies it immediately (on `pending`); the
 * write to SQLite follows asynchronously.
 */
export const setTheme = createAsyncThunk<void, ThemeMode, ThunkConfig>(
  'preferences/setTheme',
  async (theme, { extra }) => {
    await extra.preferencesRepository.saveTheme(theme);
  },
);

export const setLanguage = createAsyncThunk<void, Language, ThunkConfig>(
  'preferences/setLanguage',
  async (language, { extra }) => {
    await extra.preferencesRepository.saveLanguage(language);
  },
);

export const setThemeShortcutVisible = createAsyncThunk<
  void,
  boolean,
  ThunkConfig
>('preferences/setThemeShortcutVisible', async (visible, { extra }) => {
  await extra.preferencesRepository.saveShowThemeShortcut(visible);
});

export const setLanguageShortcutVisible = createAsyncThunk<
  void,
  boolean,
  ThunkConfig
>('preferences/setLanguageShortcutVisible', async (visible, { extra }) => {
  await extra.preferencesRepository.saveShowLanguageShortcut(visible);
});

export const setBookmarksShortcutVisible = createAsyncThunk<
  void,
  boolean,
  ThunkConfig
>('preferences/setBookmarksShortcutVisible', async (visible, { extra }) => {
  await extra.preferencesRepository.saveShowBookmarksShortcut(visible);
});

export const setStartupScreen = createAsyncThunk<
  void,
  StartupScreen,
  ThunkConfig
>('preferences/setStartupScreen', async (screen, { extra }) => {
  await extra.preferencesRepository.saveStartupScreen(screen);
});

export const setToolsLayout = createAsyncThunk<void, ToolsLayout, ThunkConfig>(
  'preferences/setToolsLayout',
  async (layout, { extra }) => {
    await extra.preferencesRepository.saveToolsLayout(layout);
  },
);

const initialState: PreferencesState = {
  hydrated: false,
  theme: 'light',
  language: DEFAULT_LANGUAGE,
  showThemeShortcut: DEFAULT_SHORTCUT_VISIBLE,
  showLanguageShortcut: DEFAULT_SHORTCUT_VISIBLE,
  showBookmarksShortcut: DEFAULT_SHORTCUT_VISIBLE,
  startupScreen: DEFAULT_STARTUP_SCREEN,
  toolsLayout: DEFAULT_TOOLS_LAYOUT,
  saveErrors: {
    theme: null,
    language: null,
    showThemeShortcut: null,
    showLanguageShortcut: null,
    showBookmarksShortcut: null,
    startupScreen: null,
    toolsLayout: null,
  },
  loadError: null,
};

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(hydratePreferences.fulfilled, (state, action) => {
        state.theme = action.payload.theme;
        state.language = action.payload.language;
        state.showThemeShortcut = action.payload.showThemeShortcut;
        state.showLanguageShortcut = action.payload.showLanguageShortcut;
        state.showBookmarksShortcut = action.payload.showBookmarksShortcut;
        state.startupScreen = action.payload.startupScreen;
        state.toolsLayout = action.payload.toolsLayout;
        state.loadError = action.payload.loadError;
        state.hydrated = true;
      })

      .addCase(setTheme.pending, (state, action) => {
        state.theme = action.meta.arg;
      })
      // A result only counts if it is for the value currently selected, so an
      // older, slower write cannot overwrite the outcome of a newer one.
      .addCase(setTheme.fulfilled, (state, action) => {
        if (state.theme === action.meta.arg) {
          state.saveErrors.theme = null;
        }
      })
      .addCase(setTheme.rejected, (state, action) => {
        if (state.theme === action.meta.arg) {
          state.saveErrors.theme = messageOf(action.error);
        }
      })

      .addCase(setLanguage.pending, (state, action) => {
        state.language = action.meta.arg;
      })
      .addCase(setLanguage.fulfilled, (state, action) => {
        if (state.language === action.meta.arg) {
          state.saveErrors.language = null;
        }
      })
      .addCase(setLanguage.rejected, (state, action) => {
        if (state.language === action.meta.arg) {
          state.saveErrors.language = messageOf(action.error);
        }
      })

      .addCase(setThemeShortcutVisible.pending, (state, action) => {
        state.showThemeShortcut = action.meta.arg;
      })
      .addCase(setThemeShortcutVisible.fulfilled, (state, action) => {
        if (state.showThemeShortcut === action.meta.arg) {
          state.saveErrors.showThemeShortcut = null;
        }
      })
      .addCase(setThemeShortcutVisible.rejected, (state, action) => {
        if (state.showThemeShortcut === action.meta.arg) {
          state.saveErrors.showThemeShortcut = messageOf(action.error);
        }
      })

      .addCase(setLanguageShortcutVisible.pending, (state, action) => {
        state.showLanguageShortcut = action.meta.arg;
      })
      .addCase(setLanguageShortcutVisible.fulfilled, (state, action) => {
        if (state.showLanguageShortcut === action.meta.arg) {
          state.saveErrors.showLanguageShortcut = null;
        }
      })
      .addCase(setLanguageShortcutVisible.rejected, (state, action) => {
        if (state.showLanguageShortcut === action.meta.arg) {
          state.saveErrors.showLanguageShortcut = messageOf(action.error);
        }
      })

      .addCase(setBookmarksShortcutVisible.pending, (state, action) => {
        state.showBookmarksShortcut = action.meta.arg;
      })
      .addCase(setBookmarksShortcutVisible.fulfilled, (state, action) => {
        if (state.showBookmarksShortcut === action.meta.arg) {
          state.saveErrors.showBookmarksShortcut = null;
        }
      })
      .addCase(setBookmarksShortcutVisible.rejected, (state, action) => {
        if (state.showBookmarksShortcut === action.meta.arg) {
          state.saveErrors.showBookmarksShortcut = messageOf(action.error);
        }
      })

      .addCase(setStartupScreen.pending, (state, action) => {
        state.startupScreen = action.meta.arg;
      })
      .addCase(setStartupScreen.fulfilled, (state, action) => {
        if (state.startupScreen === action.meta.arg) {
          state.saveErrors.startupScreen = null;
        }
      })
      .addCase(setStartupScreen.rejected, (state, action) => {
        if (state.startupScreen === action.meta.arg) {
          state.saveErrors.startupScreen = messageOf(action.error);
        }
      })

      .addCase(setToolsLayout.pending, (state, action) => {
        state.toolsLayout = action.meta.arg;
      })
      .addCase(setToolsLayout.fulfilled, (state, action) => {
        if (state.toolsLayout === action.meta.arg) {
          state.saveErrors.toolsLayout = null;
        }
      })
      .addCase(setToolsLayout.rejected, (state, action) => {
        if (state.toolsLayout === action.meta.arg) {
          state.saveErrors.toolsLayout = messageOf(action.error);
        }
      });
  },
});

export const preferencesReducer = preferencesSlice.reducer;
