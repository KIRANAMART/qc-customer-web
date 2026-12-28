import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

/**
 * useSearchParams() for tests that really change the address, as Next does it: it follows
 * pushState, replaceState and the Back button. Call resetAddress() before each test.
 */
export function useAddress(): URLSearchParams {
  const search = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      window.addEventListener('popstate', onChange);
      return () => {
        listeners.delete(onChange);
        window.removeEventListener('popstate', onChange);
      };
    },
    () => window.location.search
  );
  return new URLSearchParams(search);
}

let watched = false;
export function resetAddress(path: string) {
  if (!watched) {
    watched = true;
    for (const name of ['pushState', 'replaceState'] as const) {
      const original = window.history[name].bind(window.history);
      window.history[name] = (...args) => {
        original(...args);
        tell();
      };
    }
  }
  window.history.replaceState(null, '', path);
}
