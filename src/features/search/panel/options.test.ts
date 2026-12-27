import { describe, expect, it } from 'vitest';
import { mockSearch } from '@/lib/search/adapters/mock';
import { optionsFor } from './options';

const keys = async (typed: string, recent: string[] = []) =>
  optionsFor(typed, await mockSearch.suggestions(typed, null), recent).map(({ key }) => key);

describe('lines of the suggestions', () => {
  it('own searches first, at most 2 and not twice, then words, category, products, all', async () => {
    const all = await keys('mil', ['curd', 'Milk', 'milk bread', 'cow milk', 'family pack']);
    expect(all.slice(0, 3)).toEqual(['recent Milk', 'recent milk bread', 'word toned milk']);
    expect(all.filter((key) => key.startsWith('product'))).toHaveLength(3);
    expect(all.at(-5)).toMatch(/^category/);
    expect(all.at(-1)).toBe('all');
  });

  it('nothing found is no list, not a list with only "See all"', async () => {
    expect(await keys('dragon fruit jam')).toEqual([]);
  });

  it('every line leads somewhere', async () => {
    const options = optionsFor('mil', await mockSearch.suggestions('mil', null), []);
    const href = (kind: string) => options.find((option) => option.kind === kind)?.href;
    expect(href('word')).toBe('/search?q=milk');
    expect(href('category')).toBe('/category/milk');
    expect(href('product')).toBe('/product/toned-milk-pr-000015');
    expect(href('all')).toBe('/search?q=mil');
  });
});
