'use client';

import { useSyncExternalStore } from 'react';
import { noRecentSearches, onRecentSearches, recentSearches } from '@/lib/search/recent-searches';

/** Newest first. Empty on the server: only the browser knows them. */
export const useRecentSearches = () =>
  useSyncExternalStore(onRecentSearches, recentSearches, noRecentSearches);
