import type { NavigatorScreenParams } from '@react-navigation/native';

/** The stack inside the News tab (the tab bar stays visible on both screens). */
export type NewsStackParamList = {
  NewsList: undefined;
  /** The articles the user bookmarked, readable without a network. */
  SavedArticles: undefined;
  /**
   * `articleId` is the WordPress post ID. With `fromSaved` the article is read
   * from its saved snapshot in SQLite and no WordPress request is made.
   * `unavailable` shows "Article not available" without a request, once
   * WordPress has said so.
   */
  ArticleDetail: {
    articleId: number;
    fromSaved?: boolean;
    unavailable?: boolean;
  };
};

/** The stack inside the Tools tab. */
export type ToolsStackParamList = {
  ToolsList: undefined;
  /** The existing calculator screen; it shows the selected calculator. */
  Calculators: undefined;
};

export type RootTabParamList = {
  Home: undefined;
  News: NavigatorScreenParams<NewsStackParamList>;
  /**
   * The Tools tab. The route keeps its first name because it is saved as a
   * startup screen preference.
   */
  Calculator: NavigatorScreenParams<ToolsStackParamList> | undefined;
  Settings: undefined;
};

/** The root stack: the four bottom tabs, plus screens that open above them. */
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<RootTabParamList>;
  CalculatorSettings: undefined;
  /** About Madheshi (opened from Settings > About & Support). */
  About: undefined;
  /** Help & FAQ (opened from Settings > About & Support). */
  Help: undefined;
  /** Contact Us (opened from Settings > About & Support). */
  Contact: undefined;
};
