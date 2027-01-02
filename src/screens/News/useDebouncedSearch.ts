import { useCallback, useEffect, useState } from 'react';

export const SEARCH_DEBOUNCE_MS = 450;

/**
 * The search box text and the term actually searched for, which follows 450 ms
 * after typing stops. Emptying the box applies at once.
 */
export function useDebouncedSearch() {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const next = text.trim();
    if (next === '') {
      setSearch('');
      return undefined;
    }
    const timer = setTimeout(() => setSearch(next), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  /** Apply the typed text now, without waiting. */
  const flush = useCallback(() => setSearch(text.trim()), [text]);

  return { text, setText, search, flush };
}
