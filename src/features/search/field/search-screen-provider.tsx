'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { SearchScreen } from './search-screen';

const SearchScreenContext = createContext<(words?: string) => void>(() => {});

/** Opens the search screen of the phone, with the words of the open results page. */
export const useOpenSearch = () => useContext(SearchScreenContext);

/**
 * The one search screen of the shop (phone). It gets an entry in the history of the browser, so the
 * Back button of the phone closes it and the page behind is where it was.
 */
export function SearchScreenProvider({ children }: { children: React.ReactNode }) {
  const [words, setWords] = useState<string | null>(null);
  const isOpen = useRef(false);

  const openSearch = useCallback((initial = '') => {
    if (isOpen.current) return;
    isOpen.current = true;
    window.history.pushState(null, '', window.location.href);
    setWords(initial);
  }, []);

  useEffect(() => {
    const onBack = () => {
      isOpen.current = false;
      setWords(null);
    };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  return (
    <SearchScreenContext value={openSearch}>
      {children}
      <SearchScreen
        words={words}
        onBack={() => {
          // Closes through popstate. Asked twice it would leave the page.
          if (!isOpen.current) return;
          isOpen.current = false;
          window.history.back();
        }}
        onLeave={() => {
          isOpen.current = false;
          setWords(null);
        }}
      />
    </SearchScreenContext>
  );
}
