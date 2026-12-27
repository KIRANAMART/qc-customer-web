import { describe, expect, it } from 'vitest';
import {
  countFilters,
  isNarrowed,
  listQueryString,
  listUrl,
  NO_FILTERS,
  parseListQuery,
  toggleChoice,
  withoutCategory
} from './list-query';

const BRAND = '01k0dem0b00000000000000001';
const plain = { sort: 'recommended', page: 1, filters: NO_FILTERS };

describe('list query', () => {
  it('reads every filter, the order and the page, and writes the same address again', () => {
    const text = `?offer=1&our_store=1&category=toned-milk&food=veg&brand=${BRAND}&price=0-4999,10000-&origin=be,it&sort=price-low&page=3`;
    const query = parseListQuery(new URLSearchParams(text));
    expect(query).toEqual({
      sort: 'price_low',
      page: 3,
      filters: {
        category: ['toned-milk'],
        offer: true,
        ourStore: true,
        foodType: ['veg'],
        brand: [BRAND],
        price: ['0-4999', '10000-'],
        country: ['be', 'it']
      }
    });
    expect(listQueryString(query)).toBe(text);
    expect(countFilters(query.filters)).toBe(9);
  });

  it('leaves out what it does not know', () => {
    const junk = {
      offer: 'yes',
      brand: '<script>',
      price: 'cheap',
      origin: 'india',
      sort: 'magic',
      page: '-2'
    };
    expect(parseListQuery(junk)).toEqual(plain);
    expect(parseListQuery({ page: '1.5' }).page).toBe(1);
    expect(parseListQuery({ origin: ['in', 'in,be'] }).filters.country).toEqual(['in', 'be']);
  });

  it('writes nothing for the plain list', () => {
    expect(listQueryString(parseListQuery({}))).toBe('');
    expect(isNarrowed(parseListQuery({ page: '2' }))).toBe(false);
    expect(isNarrowed(parseListQuery({ sort: 'newest' }))).toBe(true);
    expect(isNarrowed(parseListQuery({ offer: '1' }))).toBe(true);
  });

  it('ticks and unticks a choice', () => {
    const on = toggleChoice(NO_FILTERS, 'country', 'be');
    expect(on.country).toEqual(['be']);
    expect(toggleChoice(on, 'country', 'be')).toEqual(NO_FILTERS);
  });

  it('goes behind the words of a search', () => {
    const query = parseListQuery({ offer: '1', page: '2' });
    expect(listUrl('/category/milk', query)).toBe('/category/milk?offer=1&page=2');
    expect(listUrl('/search?q=milk', query)).toBe('/search?q=milk&offer=1&page=2');
  });

  it('a category page has no category filter', () => {
    const query = parseListQuery({ category: 'toned-milk', offer: '1' });
    expect(withoutCategory(query).filters).toEqual({ ...NO_FILTERS, offer: true });
  });
});
