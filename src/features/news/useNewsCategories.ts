import { useCallback, useEffect } from 'react';

import {
  loadCachedCategories,
  saveCachedCategories,
  selectCachedCategories,
  selectCachedCategoriesStatus,
} from '../newsCache';
import { useAppDispatch, useAppSelector } from '../../store';

import { useGetCategoriesQuery } from './newsApi';
import type { NewsCategory } from './newsTypes';

export interface NewsCategories {
  /** The live list, else the one last stored on this device. */
  categories: NewsCategory[];
  status: 'loading' | 'error' | 'ready';
  refresh: () => void;
}

/** The category selector's data; a failed request keeps the stored list. */
export function useNewsCategories(): NewsCategories {
  const dispatch = useAppDispatch();
  const stored = useAppSelector(selectCachedCategories);
  const storedStatus = useAppSelector(selectCachedCategoriesStatus);
  const { data, isError, isFetching, refetch } = useGetCategoriesQuery();

  useEffect(() => {
    dispatch(loadCachedCategories());
  }, [dispatch]);

  // Only a complete, successful answer replaces what is stored.
  useEffect(() => {
    if (data) {
      dispatch(saveCachedCategories(data));
    }
  }, [dispatch, data]);

  const categories = data ?? stored;
  let status: NewsCategories['status'] = 'loading';
  if (data || categories.length > 0) {
    status = 'ready';
  } else if (isError && !isFetching && storedStatus === 'ready') {
    status = 'error';
  }

  const refresh = useCallback(() => {
    refetch();
  }, [refetch]);

  return { categories, status, refresh };
}
