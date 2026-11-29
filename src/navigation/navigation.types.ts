import type { NavigatorScreenParams } from '@react-navigation/native';

/** The stack inside the News tab (the tab bar stays visible on both screens). */
export type NewsStackParamList = {
  NewsList: undefined;
  /** `articleId` is the WordPress post ID. */
  ArticleDetail: { articleId: number };
};

export type RootTabParamList = {
  Home: undefined;
  News: NavigatorScreenParams<NewsStackParamList>;
  Calculator: undefined;
  Settings: undefined;
};

/** The root stack: the four bottom tabs, plus screens that open above them. */
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<RootTabParamList>;
  CalculatorSettings: undefined;
};
