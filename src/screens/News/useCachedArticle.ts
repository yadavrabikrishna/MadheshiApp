import { useEffect, useState } from 'react';

import type { NewsArticle } from '../../features/news';
import { loadCachedArticle } from '../../features/newsCache';
import { useAppDispatch } from '../../store';

export type CachedArticleState =
  | { status: 'loading'; article: null }
  | { status: 'ready'; article: NewsArticle }
  /** Not cached, unreadable, or SQLite could not be read. */
  | { status: 'missing'; article: null };

/**
 * Reads the offline copy of an article that was opened before (no network).
 * Does nothing while `enabled` is false.
 */
export function useCachedArticle(
  articleId: number,
  enabled: boolean,
): CachedArticleState {
  const dispatch = useAppDispatch();
  const [state, setState] = useState<CachedArticleState>({
    status: 'loading',
    article: null,
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    let cancelled = false;
    setState({ status: 'loading', article: null });
    dispatch(loadCachedArticle(articleId))
      .unwrap()
      .then(
        article => {
          if (!cancelled) {
            setState(
              article
                ? { status: 'ready', article }
                : { status: 'missing', article: null },
            );
          }
        },
        () => {
          if (!cancelled) {
            setState({ status: 'missing', article: null });
          }
        },
      );
    return () => {
      cancelled = true;
    };
  }, [articleId, enabled, dispatch]);

  return state;
}
