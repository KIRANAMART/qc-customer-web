// The words of a search, as typed or from the address. The backend has the same limits (KAN-373).

export const MAX_LETTERS = 80;
const MIN_LETTERS = 2;

/** One space between words, nothing around them, at most 80 letters. */
export const cleanWords = (text: string) =>
  text.replace(/\s+/g, ' ').trim().slice(0, MAX_LETTERS).trim();

/** Two letters or digits; spaces, signs and accents do not count. */
export const enoughLetters = (text: string) =>
  (text.normalize('NFKD').match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= MIN_LETTERS;

/** "/search?q=toned+milk", or the page without words. */
export function searchPath(words: string): string {
  const q = cleanWords(words);
  return q ? `/search?${new URLSearchParams({ q })}` : '/search';
}

/** The same words, for "did we have this one": capital letters make no difference. */
export const sameWords = (a: string, b: string) =>
  cleanWords(a).toLowerCase() === cleanWords(b).toLowerCase();
