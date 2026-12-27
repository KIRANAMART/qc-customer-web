'use client';

import { useEffect } from 'react';
import { rememberSearch } from '@/lib/search/recent-searches';

/** Keeps the words on this device. Only used when the search found something. */
export function RememberSearch({ words }: { words: string }) {
  useEffect(() => rememberSearch(words), [words]);
  return null;
}
