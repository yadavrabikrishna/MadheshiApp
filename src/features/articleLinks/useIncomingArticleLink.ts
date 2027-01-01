import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';

import { isSiteUrl, parseArticleUrl } from './parseArticleUrl';

export interface IncomingArticleLink {
  /** Increases with every link, so opening the same URL again still counts. */
  key: number;
  /** The address as received, for handing back to the browser. */
  url: string;
  /** The possible article slug, or null when this cannot be an article. */
  slug: string | null;
}

/**
 * Collects website links from a cold start and while the app is running. Call it
 * above `AppBootstrap`: a link that arrives while storage is still loading is
 * kept until the navigation is ready to take it. Other hosts are ignored.
 */
export function useIncomingArticleLink() {
  const [link, setLink] = useState<IncomingArticleLink | null>(null);
  const lastKey = useRef(0);

  useEffect(() => {
    let active = true;
    let receivedWhileRunning = false;

    const receive = (url: unknown) => {
      // Android 11 and older also send us categories, tags and files. Those
      // are kept so they can be handed back to the browser.
      if (!isSiteUrl(url)) {
        return false;
      }
      const slug = parseArticleUrl(url);
      lastKey.current += 1;
      setLink({ key: lastKey.current, url, slug });
      return true;
    };

    const subscription = Linking.addEventListener('url', ({ url }) => {
      receivedWhileRunning = receive(url) || receivedWhileRunning;
    });
    // Read once per mount. A newer live link always wins over the launch URL.
    Linking.getInitialURL()
      .then(url => {
        if (active && !receivedWhileRunning) {
          receive(url);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const clear = useCallback((key: number) => {
    setLink(current => (current?.key === key ? null : current));
  }, []);

  return [link, clear] as const;
}
