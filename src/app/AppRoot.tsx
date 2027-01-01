import {
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { useState } from 'react';
import { StatusBar } from 'react-native';

import type { IncomingArticleLink } from '../features/articleLinks';
import { AppNavigator } from '../navigation/AppNavigator';
import type { RootStackParamList } from '../navigation/navigation.types';
import { getNavigationTheme, useAppTheme } from '../theme';
import { ArticleLinkHandler } from './ArticleLinkHandler';

interface AppRootProps {
  /** A website article link waiting to be opened. */
  articleLink?: IncomingArticleLink | null;
  onArticleLinkHandled?: (key: number) => void;
}

const ignore = () => undefined;

/** The themed app UI. Must render inside the Redux provider. */
export function AppRoot({
  articleLink = null,
  onArticleLinkHandled = ignore,
}: AppRootProps) {
  const theme = useAppTheme();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const [navigationReady, setNavigationReady] = useState(false);

  return (
    <>
      <StatusBar barStyle={theme.statusBarStyle} />
      <NavigationContainer
        ref={navigationRef}
        onReady={() => setNavigationReady(true)}
        theme={getNavigationTheme(theme)}
      >
        <AppNavigator />
      </NavigationContainer>
      <ArticleLinkHandler
        link={articleLink}
        onHandled={onArticleLinkHandled}
        navigation={navigationRef}
        navigationReady={navigationReady}
      />
    </>
  );
}
