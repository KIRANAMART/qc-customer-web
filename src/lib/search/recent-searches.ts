// "Recent searches" (KAN-379): only in this browser, never on our servers. Logging out deletes them.
import { cleanWords, enoughLetters, sameWords } from './words';

const KEY = 'qc_recent_searches';
const MAX_KEPT = 10;
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

interface Entry {
  words: string;
  /** Time of the last search. */
  at: number;
}

const NONE: readonly string[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; words: readonly string[] } = { raw: null, words: NONE };

function isEntry(value: unknown): value is Entry {
  const entry = value as Entry | null;
  return typeof entry?.words === 'string' && typeof entry.at === 'number';
}

/** Private windows and full storage throw: then there are just no recent searches. */
function rawValue(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function read(raw = rawValue()): Entry[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    const oldest = Date.now() - MAX_AGE_MS;
    return Array.isArray(value) ? value.filter(isEntry).filter((e) => e.at > oldest) : [];
  } catch {
    return [];
  }
}

function write(entries: Entry[]) {
  try {
    if (entries.length === 0) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_KEPT)));
  } catch {
    // Not kept, see rawValue.
  }
  for (const listener of listeners) listener();
}

/** Newest first. The same array until something changes, as useSyncExternalStore wants it. */
export function recentSearches(): readonly string[] {
  const raw = rawValue();
  if (raw !== cache.raw) cache = { raw, words: read(raw).map((entry) => entry.words) };
  return cache.words;
}

export const noRecentSearches = () => NONE;

export function onRecentSearches(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** To the top of the list; the same words are kept once. */
export function rememberSearch(text: string) {
  const words = cleanWords(text);
  if (!enoughLetters(words)) return;
  write([{ words, at: Date.now() }, ...read().filter((e) => !sameWords(e.words, words))]);
}

export const forgetSearch = (words: string) =>
  write(read().filter((entry) => !sameWords(entry.words, words)));

/** Deletes all; the answer puts them back ("Undo"). */
export function clearRecentSearches(): () => void {
  const before = read();
  write([]);
  return () => write([...read(), ...before]);
}
