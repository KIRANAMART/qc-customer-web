import { describe, expect, it } from 'vitest';
import { cleanWords, enoughLetters, sameWords, searchPath } from './words';

describe('words of a search', () => {
  it('are cleaned and cut', () => {
    expect(cleanWords('  toned \n milk ')).toBe('toned milk');
    expect(cleanWords('a'.repeat(100))).toHaveLength(80);
    expect(sameWords('Toned  Milk', 'toned milk')).toBe(true);
  });

  it('need two letters or digits', () => {
    for (const text of ['', 'a', ' a ', 'a!', '- -']) expect(enoughLetters(text), text).toBe(false);
    for (const text of ['ab', 'a b', '7u', 'दूध']) expect(enoughLetters(text), text).toBe(true);
  });

  it('are safe in the address', () => {
    expect(searchPath('atta 10 kg')).toBe('/search?q=atta+10+kg');
    expect(searchPath('m&m? #1')).toBe('/search?q=m%26m%3F+%231');
    expect(searchPath(' ')).toBe('/search');
  });
});
