import { describe, expect, it } from 'vitest';
import { NO_FILTERS } from '@/lib/shop/list-query';
import { createLaravelSearch } from './laravel';

const HERE = { latitude: 12.9352, longitude: 77.6245 };

function backend(answer: () => Response) {
  const calls: Request[] = [];
  const search = createLaravelSearch({
    forwardedHeaders: async () => ({ 'X-Forwarded-For': '203.0.113.7' }),
    fetch: async (request) => {
      calls.push(request);
      return answer();
    }
  });
  return { search, calls };
}

describe('laravel search', () => {
  it('sends words, filters and order as the backend reads them, the place in a header', async () => {
    const details = { outcome: 'found', filters: { category: [], offer: 3 } };
    const { search, calls } = backend(() =>
      Response.json({ data: [], meta: { current_page: 2, last_page: 4, total: 90, details } })
    );
    const filters = { ...NO_FILTERS, offer: true, category: ['atta', 'rice'] };
    const page = await search.search(
      'atta 10 kg & more',
      { sort: 'recommended', page: 2, filters },
      HERE,
      1
    );
    const url = new URL(calls[0]!.url);
    expect(url.pathname).toBe('/customer/v1/catalog/search');
    expect(url.searchParams.get('q')).toBe('atta 10 kg & more');
    expect(url.searchParams.get('sort')).toBe('best_match');
    expect(url.searchParams.get('offer')).toBe('1');
    expect(url.searchParams.getAll('category[]')).toEqual(['atta', 'rice']);
    expect(url.searchParams.get('per_page')).toBe('1');
    expect(calls[0]!.headers.get('x-delivery-location')).toBe('12.9352,77.6245');
    // Without it all visitors would share one limit of 60 suggestions a minute.
    expect(calls[0]!.headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(page).toMatchObject({ page: 2, lastPage: 4, total: 90, details });
  });

  it('reads suggestions and popular words', async () => {
    const data = { words: ['milk'] };
    const { search, calls } = backend(() => Response.json({ data }));
    expect(await search.suggestions('mil', null)).toEqual(data);
    expect(await search.popularWords(null)).toEqual(['milk']);
    expect(calls.map((call) => new URL(call.url).pathname)).toEqual([
      '/customer/v1/catalog/search/suggestions',
      '/customer/v1/catalog/search/popular'
    ]);
  });

  it('says how long to wait after too many calls', async () => {
    const { search } = backend(
      () => new Response('{}', { status: 429, headers: { 'Retry-After': '17' } })
    );
    await expect(search.suggestions('mil', null)).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      retryAfter: 17
    });
  });
});
