import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppBootstrap, AppRoot } from './src/app';
import { useIncomingArticleLink } from './src/features/articleLinks';

function App() {
  // Above AppBootstrap, so a link received during startup is not lost.
  const [articleLink, clearArticleLink] = useIncomingArticleLink();

  return (
    <SafeAreaProvider>
      <AppBootstrap>
        <AppRoot
          articleLink={articleLink}
          onArticleLinkHandled={clearArticleLink}
        />
      </AppBootstrap>
    </SafeAreaProvider>
  );
}

export default App;
