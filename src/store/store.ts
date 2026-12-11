import { combineReducers, configureStore } from '@reduxjs/toolkit';

import {
  bookmarksReducer,
  type BookmarksThunkExtra,
} from '../features/bookmarks';
import {
  calculationHistoryReducer,
  type HistoryThunkExtra,
} from '../features/calculationHistory';
import {
  newsCacheReducer,
  type NewsCacheThunkExtra,
} from '../features/newsCache';
import { appUpdateReducer } from '../features/appUpdate';
import { calculatorsReducer } from '../features/calculators';
import { newsApi } from '../features/news';
import { interestRateConfigReducer } from '../features/interestRateConfig';
import {
  preferencesReducer,
  type PreferencesThunkExtra,
} from '../features/preferences';

const rootReducer = combineReducers({
  preferences: preferencesReducer,
  calculators: calculatorsReducer,
  interestRateConfig: interestRateConfigReducer,
  bookmarks: bookmarksReducer,
  calculationHistory: calculationHistoryReducer,
  newsCache: newsCacheReducer,
  appUpdate: appUpdateReducer,
  [newsApi.reducerPath]: newsApi.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/**
 * Build the app store. Dependencies are injected (instead of imported) so the
 * store works with the real SQLite repository on device and a test database in Jest.
 */
export function createAppStore(
  extra: PreferencesThunkExtra &
    BookmarksThunkExtra &
    NewsCacheThunkExtra &
    HistoryThunkExtra,
) {
  return configureStore({
    reducer: rootReducer,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({ thunk: { extraArgument: extra } }).concat(
        newsApi.middleware,
      ),
  });
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
