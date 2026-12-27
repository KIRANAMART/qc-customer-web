import { describe, expect, it } from 'vitest';
import {
  countFilters,
  isNarrowed,
  listQueryString,
  NO_FILTERS,
  parseListQuery,
  toggleChoice
} from './list-query';

const BRAND = '01k0dem0b00000000000000001';
const plain = { sort: 'recommended', page: 1, filters: NO_FILTERS };

describe('list query', () => {
  it('reads every filter, the order and the page, and writes the same address again', () => {
    const text = `?offer=1&our_store=1&food=veg&brand=${BRAND}&price=0-4999,10000-&origin=be,it&sort=price-low&page=3`;
    const query = parseListQuery(new URLSearchParams(text));
    expect(query).toEqual({
      sort: 'price_low',
      page: 3,
      filters: {
        offer: true,
        ourStore: true,
        foodType: ['veg'],
        brand: [BRAND],
        price: ['0-4999', '10000-'],
        country: ['be', 'it']
      }
    });
    expect(listQueryString(query)).toBe(text);
    expect(countFilters(query.filters)).toBe(8);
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
});
