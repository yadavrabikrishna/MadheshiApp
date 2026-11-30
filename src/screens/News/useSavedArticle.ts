import { useEffect, useState } from 'react';

import { loadSavedArticle } from '../../features/bookmarks';
import type { NewsArticle } from '../../features/news';
import { useAppDispatch } from '../../store';

export type SavedArticleState =
  | { status: 'loading'; article: null }
  | { status: 'ready'; article: NewsArticle }
  /** Not saved, unreadable, or SQLite could not be read. */
  | { status: 'missing'; article: null };

/**
 * Reads one saved article snapshot from SQLite (offline: no network request).
 * Does nothing while `enabled` is false.
 */
export function useSavedArticle(
  articleId: number,
  enabled: boolean,
): SavedArticleState {
  const dispatch = useAppDispatch();
  const [state, setState] = useState<SavedArticleState>({
    status: 'loading',
    article: null,
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    let cancelled = false;
    setState({ status: 'loading', article: null });
    dispatch(loadSavedArticle(articleId))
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
